// Government market data proxy. Query keys stay server-side.
const RESOURCE='9ef84268-d588-465a-a308-a864a43d0070';
export function cleanRegion(value){return typeof value==='string'&&value.trim().length<=100&&/^[\p{L}\p{N}\s().&'\-]+$/u.test(value.trim())?value.trim():'';}
export function normalizeRecords(records){
 return (Array.isArray(records)?records:[]).slice(0,150).flatMap(r=>{
  const min=Number(r?.min_price),modal=Number(r?.modal_price),commodity=typeof r?.commodity==='string'?r.commodity.trim().slice(0,100):'';
  if(!commodity||!String(r?.min_price??'').trim()||!String(r?.modal_price??'').trim()||!Number.isFinite(min)||!Number.isFinite(modal)||min<0||modal<min||modal>10_000_000)return [];
  return [{commodity,min_price:min,modal_price:modal,market:typeof r.market==='string'?r.market.slice(0,100):'',arrival_date:typeof r.arrival_date==='string'?r.arrival_date.slice(0,30):''}];
 });
}
async function loadRecords(state,district,key){
 const url=new URL('https://api.data.gov.in/resource/'+RESOURCE);url.searchParams.set('api-key',key);url.searchParams.set('format','json');url.searchParams.set('limit','150');url.searchParams.set('filters[state]',state);if(district)url.searchParams.set('filters[district]',district);
 const r=await fetch(url,{signal:AbortSignal.timeout(4500)});if(!r.ok)throw Error('provider unavailable');
 const data=await r.json();return normalizeRecords(data.records);
}
export default async function handler(req,res){
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed'});}
 const state=cleanRegion(req.query?.state),district=cleanRegion(req.query?.district);
 if(!state||req.query?.district&&!district)return res.status(400).json({error:'Choose a valid state/region'});
 const key=process.env.DATA_GOV_IN_API_KEY;
 if(!key)return res.status(503).json({error:'Market-data key not configured'});
 try{
  let records=await loadRecords(state,district,key),scope=district?'district':'state';
  if(!records.length&&district){records=await loadRecords(state,'',key);scope='state';}
  res.setHeader('Cache-Control','public, s-maxage=300, stale-while-revalidate=300');
  return res.status(200).json({records,scope,source:'data.gov.in',retrievedAt:new Date().toISOString()});
 }catch{return res.status(502).json({error:'Government market data unavailable'});}
}
