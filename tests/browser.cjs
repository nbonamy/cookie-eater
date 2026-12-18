const {webkit}=require('playwright');
const fs=require('node:fs');const assert=require('node:assert/strict');
const {createFixtureServer}=require('../scripts/fixtures.cjs');
const engine=fs.readFileSync('Extension/engine.js','utf8'),content=fs.readFileSync('Extension/content.js','utf8');
(async()=>{
 const server=createFixtureServer();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));server.unref();
 const base='http://127.0.0.1:'+server.address().port+'/?case=';
 const browser=await webkit.launch();
 try {
  function mockBrowser() {
   window.__outcomes=[];window.__finalOutcomes=()=>__outcomes.filter(e=>!['acceptanceClicked','rejectionClicked'].includes(e.evidence));window.__modelCalls=0;window.__paused=false;window.__ai=true;
   const listeners=[],changes=[];
   window.__retry=()=>listeners.forEach(fn=>fn({type:'retry'}));
   window.__pause=value=>{__paused=value;changes.forEach(fn=>fn({pausedSites:{newValue:value?['127.0.0.1']:[]}},'local'));};
   window.browser={runtime:{onMessage:{addListener:fn=>listeners.push(fn)},sendMessage:async msg=>{
    if(msg.policyVersion!==1)throw Error('Current content must use the safety protocol');
    if(msg.type==='state')return {host:'127.0.0.1',paused:__paused,aiEnabled:__ai};
    if(msg.type==='outcome'){const index=__outcomes.findIndex(e=>e.id===msg.id);if(index>=0)__outcomes[index]=msg;else __outcomes.push(msg);await __reportOutcome(msg);return {ok:true};}
    if(msg.type==='interpret'){
     __modelCalls++;
     if(window.__forceWrongModel)return {action:'reject',effect:'rejectOptionalCookies',requiresPaymentOrAccount:false,alternatives:'rejectionAvailable',isCookieConsent:true,confidence:1,candidateID:msg.candidates[0]?.id};
     if(window.__delayInference)await new Promise(r=>setTimeout(r,1200));
     if(window.__busyCount>0){__busyCount--;return {action:'none',model:'busy'};}
     if(window.__unavailable)return {action:'none',model:'unavailable'};
     if(msg.candidates.some(c=>c.label==='Close location dialog'))return {action:'none',scope:'unrelated',model:'available'};
     const save=msg.candidates.find(c=>c.label==='Enregistrer vos préférences et fermer');
     if(save&&msg.dom?.includes('aria-checked="true"'))return {action:'save',candidateID:save.id,effect:'saveNecessaryOnly',requiresPaymentOrAccount:false,alternatives:'rejectionAvailable'};
     const settings=msg.candidates.find(c=>c.label==='Paramétrer mes choix: Configurer vos consentements');
     if(settings)return {action:'settings',candidateID:settings.id,effect:'openConsentSettings',requiresPaymentOrAccount:false,alternatives:'rejectionAvailable'};
     return {action:'reject',effect:'rejectOptionalCookies',requiresPaymentOrAccount:false,alternatives:'rejectionAvailable',candidateID:msg.candidates.find(c=>['Use essential cookies only','CONFIRMER VOTRE REFUS','Nur erforderliche zulassen','Continua senza accettare'].includes(c.label))?.id||'bogus'};
    }
   }},storage:{onChanged:{addListener:fn=>changes.push(fn)}}};
  }
  const c=await browser.newContext();
  const delivered=[];await c.exposeBinding('__reportOutcome',(_,message)=>delivered.push(message));
  await c.addInitScript({content:`(${mockBrowser.toString()})();document.addEventListener('DOMContentLoaded',()=>{${engine}\n${content}});`});
  const p=await c.newPage();
  async function run(scenario){await p.goto(base+scenario);await p.waitForFunction(()=>__finalOutcomes().length>0,{},{timeout:scenario==='shadowDelayed'?40000:12000});return p.evaluate(()=>({outcomes:__outcomes,clicks:__clicks,modelCalls:__modelCalls}));}
  for(const scenario of ['xSpace','googleVideo','cookieStory','ordinaryReject','floating']){
   await p.goto(base+scenario);await p.evaluate(()=>__forceWrongModel=true);await p.waitForTimeout(2200);
   assert.deepEqual(await p.evaluate(()=>__clicks),[],scenario);assert.deepEqual(await p.evaluate(()=>__outcomes),[],scenario);
   assert.equal(await p.evaluate(()=>__modelCalls),0,scenario+' must never reach inference');assert(p.url().includes('?case='+scenario));
   console.log('PASS no authority for unrelated '+scenario+' even with a lying model');
  }
  for(const scenario of ['recognizedFloating','shadowDelayed','shadowAttachedLate','shadowModel','multiDialog','direct','french','settings','delayed','model','misleading','stuck','cookieWall','tf1','german','italian','m6']){
   const r=await run(scenario);
   assert(!r.clicks.some(x=>x.startsWith('ERROR')),JSON.stringify(r));
   if(scenario==='recognizedFloating'){assert.deepEqual(r.clicks,['Floating refusal']);assert.equal(r.outcomes[0].source,'model');assert.equal(r.modelCalls,1);}
   if(scenario.startsWith('shadow')){assert.deepEqual(r.clicks,['Shadow refusal']);assert.equal(r.outcomes[0].status,'submitted');assert.equal(r.modelCalls,scenario==='shadowModel'?1:0);}
   if(scenario==='multiDialog'){assert.deepEqual(r.clicks,['Optional cookies refused']);assert.equal(r.outcomes[0].status,'submitted');assert.equal(r.modelCalls,0);assert(await p.locator('#location').isVisible());}
   if(scenario==='direct'||scenario==='delayed')assert.equal(r.outcomes[0].status,'verified');
   if(scenario==='french'||scenario==='settings'||scenario==='model')assert.equal(r.outcomes[0].status,'submitted');
   if(scenario==='settings')assert(r.clicks.includes('Saved: optional cookies and legitimate interest off'));
   if(scenario==='model'){assert.equal(r.outcomes[0].source,'model');assert.equal(r.modelCalls,1);}
   if(scenario==='misleading'){assert.deepEqual(r.clicks,[]);assert.equal(r.outcomes[0].status,'needsAttention');}
   if(scenario==='cookieWall'){assert.deepEqual(r.clicks,['Accepted to continue']);assert.equal(r.outcomes[0].status,'accepted');assert.equal(r.outcomes[0].evidence,'acceptedToContinue');assert.equal(r.modelCalls,0);}
   if(['german','italian'].includes(scenario)){assert.deepEqual(r.clicks,['Optional purposes refused']);assert.equal(r.outcomes[0].source,'model');assert.equal(r.modelCalls,1);}
   if(scenario==='m6'){assert.deepEqual(r.clicks,['Settings opened','Refusal selected','Refusal saved']);assert.equal(r.outcomes[0].status,'submitted');assert.equal(r.outcomes[0].source,'model');assert.equal(r.modelCalls,2);}
   if(scenario==='tf1'){assert.deepEqual(r.clicks,['Initial refusal','Refusal confirmed']);assert.equal(r.outcomes[0].status,'submitted');assert.equal(r.outcomes[0].source,'model');assert.equal(r.modelCalls,1);}
   if(scenario==='stuck'){assert.equal(r.clicks.length,1);assert.equal(r.outcomes[0].evidence,'interactionLimit');}
   console.log('PASS WebKit '+scenario);
  }
  await p.goto(base+'unrelatedDelayed');
  await p.waitForTimeout(1800);assert.equal(await p.evaluate(()=>__modelCalls),0);
  assert.deepEqual(await p.evaluate(()=>__outcomes),[]);assert.deepEqual(await p.evaluate(()=>__clicks),[]);
  await p.evaluate(()=>{const notice=document.createElement('section');notice.setAttribute('role','dialog');notice.id='ch2-dialog';notice.innerHTML='<h2>Cookie choices</h2><button>Refuser tous les cookies</button>';notice.querySelector('button').onclick=()=>{record('Delayed refusal');notice.remove();};mount.append(notice);});
  await p.waitForFunction(()=>__finalOutcomes().length);assert.deepEqual(await p.evaluate(()=>__clicks),['Delayed refusal']);assert.equal(await p.evaluate(()=>__modelCalls),0);console.log('PASS unrelated dialog creates no history and cannot mask a delayed consent banner');
  await p.goto(base+'model');await p.evaluate(()=>window.__unavailable=true);
  await p.waitForFunction(()=>__finalOutcomes().length);assert.deepEqual(await p.evaluate(()=>__clicks),[]);console.log('PASS unavailable model leaves unfamiliar banner');
  await p.goto(base+'delayed');await p.evaluate(()=>__pause(true));
  await p.waitForTimeout(2300);assert.deepEqual(await p.evaluate(()=>__clicks),[]);await p.evaluate(()=>__pause(false));
  await p.waitForFunction(()=>__finalOutcomes().length);console.log('PASS pause/resume delayed banner');
  await p.goto(base+'model');await p.evaluate(()=>{__delayInference=true;setTimeout(()=>{history.pushState({},'', '?case=changed');document.querySelector('#mount').innerHTML='<section role="dialog">Cookie settings<button>Accept all</button></section>';},700);});
  await p.waitForTimeout(2600);assert.deepEqual(await p.evaluate(()=>__clicks),[]);console.log('PASS navigation cancels stale inference');
  await p.goto(base+'model');await p.evaluate(()=>window.__busyCount=1);
  await p.waitForFunction(()=>__finalOutcomes().length);assert.equal((await p.evaluate(()=>__outcomes))[0].source,'model');console.log('PASS model busy retry');
  for(const change of ['marker','ai']){
   await p.goto(base+'model');await p.evaluate(()=>__delayInference=true);await p.waitForFunction(()=>__modelCalls===1);
   await p.evaluate(change=>{if(change==='marker')document.querySelector('#onetrust-banner-sdk').removeAttribute('id');else __ai=false;},change);
   await p.waitForTimeout(1800);assert.deepEqual(await p.evaluate(()=>__clicks),[]);console.log('PASS pending model loses click authority when '+change+' changes');
  }
  await p.goto(base+'stuck');await p.waitForFunction(()=>__finalOutcomes().length);await p.evaluate(()=>__retry());
  await p.waitForFunction(()=>__finalOutcomes().length===2);assert.equal(await p.evaluate(()=>__clicks.length),2);console.log('PASS explicit retry resets bounded run');
  await p.goto(base+'frame');await p.waitForFunction(()=>document.querySelector('iframe'));
  const frame=p.frames().find(f=>f!==p.mainFrame());await frame.waitForFunction(()=>__finalOutcomes().length);
  assert.equal((await frame.evaluate(()=>__outcomes))[0].status,'submitted');assert.equal(await frame.locator('#mount').textContent(),'');assert.equal(await p.evaluate(()=>__finalOutcomes().length),0);console.log('PASS cross-origin frame');
  delivered.length=0;await p.goto(base+'removedFrame');await p.waitForFunction(()=>document.querySelector('iframe')===null);
  assert(delivered.some(e=>e.status==='submitted'),'Rejection action must survive consent-frame teardown');console.log('PASS consent frame removal preserves action history');
  await c.close();
 } finally {await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
