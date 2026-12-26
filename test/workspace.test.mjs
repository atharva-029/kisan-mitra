import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import assistant,{validatePayload,buildPrompt,enabled} from '../api/assistant.mjs';
import mandi,{normalizeRecords,cleanRegion} from '../api/mandi.mjs';

function res(){return {headers:{},code:0,body:null,setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(x){this.body=x;return this}}}
const saveEnv=()=>({GEMINI_API_KEY:process.env.GEMINI_API_KEY,KISAN_AI_ENABLED:process.env.KISAN_AI_ENABLED,GEMINI_MODEL:process.env.GEMINI_MODEL,DATA_GOV_IN_API_KEY:process.env.DATA_GOV_IN_API_KEY});
const restore=env=>{for(const [k,v] of Object.entries(env)){if(v===undefined)delete process.env[k];else process.env[k]=v}};
test('AI input validation, disabled by default and photo uncertainty',async()=>{
 assert.equal(enabled({GEMINI_API_KEY:'example-key'}),false);
 assert.equal(validatePayload({kind:'chat',query:''}),null);
 assert.equal(validatePayload({kind:'chat',query:'x'.repeat(1201)}),null);
 assert.equal(validatePayload({kind:'chat',query:'hi',history:[{role:'system',text:'x'}]}),null);
 assert.equal(validatePayload({kind:'photo',query:'',image:'not jpeg data'}),null);
 const photo=Buffer.from([255,216,255,224,1,2,3,4,5]).toString('base64');
 assert.ok(validatePayload({kind:'photo',query:'leaf',image:photo}));
 assert.match(buildPrompt({kind:'photo',language:'en'}),/uncertainty/);
 const env=saveEnv();delete process.env.KISAN_AI_ENABLED;
 try{let r=res();await assistant({method:'GET'},r);assert.equal(r.body.available,false);
 r=res();await assistant({method:'POST'},r);assert.equal(r.code,503);}finally{restore(env)}
});
test('AI proxy keeps credentials server-side and returns only generated text',async()=>{
 const env=saveEnv(),realFetch=global.fetch;process.env.GEMINI_API_KEY='test-key-not-real';process.env.KISAN_AI_ENABLED='1';process.env.GEMINI_MODEL='gemini-test';
 try{
 global.fetch=async(url,options)=>{assert.match(url,/gemini-test:generateContent$/);assert.equal(options.headers['x-goog-api-key'],'test-key-not-real');assert.ok(!url.includes('test-key-not-real'));const body=JSON.parse(options.body);assert.equal(body.contents.at(-1).parts[0].text,'Question: crop care');return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:'Visible symptoms are uncertain.'}]}}]})}};
 let r=res();await assistant({method:'POST',headers:{'content-type':'application/json',host:'test.local',origin:'https://test.local'},body:{kind:'chat',query:'crop care',language:'en'}},r);assert.equal(r.code,200);assert.equal(r.body.source,'ai');assert.ok(!JSON.stringify(r.body).includes('test-key'));
 r=res();await assistant({method:'POST',headers:{'content-type':'application/json','sec-fetch-site':'cross-site'},body:{kind:'chat',query:'crop care'}},r);assert.equal(r.code,403);
 }finally{global.fetch=realFetch;restore(env)}
});
test('market endpoint validates regions and performs labeled state fallback',async()=>{
 assert.equal(cleanRegion('Madhya Pradesh'),'Madhya Pradesh');assert.equal(cleanRegion('https://invalid.example'), '');
 assert.deepEqual(normalizeRecords([{commodity:'Bad',min_price:null,modal_price:5}]),[]);
 assert.equal(normalizeRecords([{commodity:'Wheat',min_price:'2000',modal_price:'2300'}])[0].modal_price,2300);
 const env=saveEnv(),realFetch=global.fetch;process.env.DATA_GOV_IN_API_KEY='test-market-key';let calls=0;
 try{
 global.fetch=async url=>{calls++;assert.equal(new URL(url).searchParams.get('api-key'),'test-market-key');return {ok:true,json:async()=>({records:calls===1?[]:[{commodity:'Wheat',min_price:'2100',modal_price:'2400'}]})}};
 const r=res();await mandi({method:'GET',query:{state:'Madhya Pradesh',district:'Indore'}},r);assert.equal(r.code,200);assert.equal(r.body.scope,'state');assert.equal(calls,2);assert.equal(r.body.records[0].modal_price,2400);assert.ok(!JSON.stringify(r.body).includes('test-market-key'));
 }finally{global.fetch=realFetch;restore(env)}
});
class El{
 constructor(){this.children=[];this.dataset={};this.style={};this.classList={add(){},remove(){},contains(){return false}};this.events={};this.value='';this.textContent='';this.innerText='';}
 addEventListener(k,f){this.events[k]=f}append(...x){this.children.push(...x)}appendChild(x){this.children.push(x)}replaceChildren(...x){this.children=x}setAttribute(k,v){this[k]=v}focus(){}
}
function frontend(){
 const elements={},events={},storage=new Map();
 const document={addEventListener(){},documentElement:{lang:'en'},getElementById:id=>elements[id]??=new El(),querySelectorAll:()=>[],createElement:()=>new El()};
 const window={addEventListener:(k,f)=>{(events[k]??=[]).push(f)},dispatchEvent(){},currentWeatherMetrics:null};
 const ctx=vm.createContext({window,document,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},crypto:{randomUUID:()=>String(Math.random())},console,Event,Date,URLSearchParams,AbortSignal,setTimeout,clearTimeout,setInterval,clearInterval,fetch:async()=>({ok:true,json:async()=>({records:[{commodity:'Wheat',min_price:'2100',modal_price:'2300'}],scope:'state'})})});
 const run=code=>vm.runInContext(code,ctx);
 const load=path=>run(fs.readFileSync(new URL('../public/'+path,import.meta.url),'utf8'));
 load('app.js');
 return {elements,events,storage,window,run,load};
}
test('browser data provenance, search/filter and sample-weather alerts',async()=>{
 const {elements,run,load,window}=frontend();
 await run("fetchMandiPrices('Madhya Pradesh','Indore')");
 assert.equal(run('latestMandiBasePrices.wheat.source'),'record');
 assert.equal(run('latestMandiBasePrices.rice.source'),'demo');
 assert.equal(run('latestMandiBasePrices.wheat.market'),2300);
 assert.equal(run('mandiTickerId'),null);
 load('dashboard.js');
 elements['market-filter']=new El();elements['market-filter'].value='record';
 assert.deepEqual(Array.from(window.getFilteredMarketKeys()),['wheat']);
 elements['market-search']=new El();elements['market-search'].value='rice';
 assert.equal(window.getFilteredMarketKeys().length,0);
 await run("fetchRealWeather('','','')");
 assert.equal(elements['weather-source'].dataset.source,'demo');
 assert.equal(elements['weather-alert-banner'].style.display,'none');
});
test('notebook add, completion, filtering, deletion and persistence',()=>{
 const {elements,events,storage,load}=frontend();
 load('farm-notebook.js');events.DOMContentLoaded.at(-1)();
 elements['farm-task'].value='Inspect field <test>';elements['farm-date'].value='2026-12-26';elements['farm-form'].events.submit({preventDefault(){}});
 assert.equal(elements['farm-list'].children.length,1);assert.equal(JSON.parse(storage.get('kisan-farm-notebook-v1'))[0].text,'Inspect field <test>');
 const check=elements['farm-list'].children[0].children[0].children[0];check.checked=true;check.events.change();assert.equal(JSON.parse(storage.get('kisan-farm-notebook-v1'))[0].done,true);
 elements['farm-filter'].value='pending';elements['farm-filter'].events.change();assert.equal(elements['farm-list'].children[0].className,'farm-empty');
 elements['farm-filter'].value='all';elements['farm-filter'].events.change();elements['farm-list'].children[0].children[2].onclick();assert.equal(JSON.parse(storage.get('kisan-farm-notebook-v1')).length,0);
});
