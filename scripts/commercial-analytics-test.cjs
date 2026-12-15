const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../caneta/commercial-analytics.js'),'utf8');
function setup(page='/caneta', policy=false) {
 let accepted=false, now=0, tick;
 const calls=[], handlers={}, videoHandlers={}, dom={};
 const video={duration:100,ended:false,played:{length:1,start:()=>0,end:()=>video.seconds},seconds:0,addEventListener:(n,f)=>videoHandlers[n]=f};
 class Element { constructor(href){this.href=href} closest(s){return s==='a'?this:null} }
 const scripts=[], masks={};
 const document={currentScript:{dataset:{}},referrer:'',head:{appendChild:s=>scripts.push(s)},createElement:()=>({}),getElementById:id=>scripts.find(s=>s.id===id),querySelector:s=>s==='video'?video:null,documentElement:{scrollHeight:2000,setAttribute:(k,v)=>masks[k]=v},visibilityState:'visible',addEventListener:(n,f)=>dom[n]=f};
 const window={REROUTE_MARKETING:{getConsent:()=>({status:accepted?'accepted':'rejected'})},fbq:(...x)=>calls.push(x),dispatchEvent:()=>{},addEventListener:(n,f)=>handlers[n]=f,setInterval:f=>tick=f};
 const ctx={window,document,location:{pathname:page,origin:'https://www.reroute.com.br'},innerWidth:390,innerHeight:1000,scrollY:1000,performance:{now:()=>now},URL,URLSearchParams,Element,CustomEvent:class{constructor(n,v){this.detail=v.detail}}};
 vm.runInNewContext(policy?source.replace('const clarityPolicyApproved = false','const clarityPolicyApproved = true'):source,ctx);
 return {calls,scripts,masks,accept:()=>{accepted=true;now+=1000;tick()},deny:()=>accepted=false,click:()=>dom.click({target:new Element('https://pay.kiwify.com.br/F6MJakF?email=secret@example.com')}),details:()=>dom.click({target:new Element('https://www.reroute.com.br/ebook')}),videoHandlers,video,scroll:()=>handlers.scroll(),tick:()=>{now+=1000;tick()},context:ctx};
}
for(const page of ['/caneta','/ebook']) {
 const c=setup(page,true);assert.equal(c.scripts.length,0);c.accept();c.accept();
 assert.equal(c.scripts.length,1);assert.equal(c.scripts[0].src,'https://www.clarity.ms/tag/zspfh6wjnk');
 assert.equal(c.masks['data-clarity-mask'],'true');c.click();c.click();
 assert.equal(c.context.window.clarity.q.filter(c=>c[0]==='event'&&c[1]==='CommercialCheckoutClick').length,1);
 assert.equal(c.context.window.clarity.q.filter(c=>c[0]==='event'&&c[1]==='InitiateCheckout').length,0);
 c.deny();c.tick();assert.equal(c.context.window.clarity.q.filter(c=>c[0]==='stop').length,1);
 const unsafe=setup(page,true);unsafe.context.location.search='?utm_term=private-health';unsafe.accept();assert.equal(unsafe.scripts.length,0);
 const blocked=setup(page);blocked.accept();assert.equal(blocked.scripts.length,0);
}
for(const page of ['/','/admin','/conheca']) {const c=setup(page,true);assert.equal(c.scripts.length,0);assert(!c.context.window.__rerouteCommercialAnalytics);}
console.log('PASS: Clarity route isolation, default policy block, consent, strict DOM mask before injection, exclusive ID, URL guard, deduplication and stop on revocation (stub only).');
for(const page of ['/caneta','/ebook']) {
 const s=setup(page);s.click();assert.equal(s.calls.length,0);
 s.accept();s.accept();s.click();s.click();s.scroll();s.scroll();
 assert.equal(s.calls.filter(c=>c[1]==='ViewContent').length,1);
 assert.equal(s.calls.filter(c=>c[1]==='InitiateCheckout').length,0);
 assert.equal(s.calls.filter(c=>c[1]==='CommercialCheckoutClick').length,1);
 assert(!s.calls.some(c=>['Purchase','Lead','PageView'].includes(c[1])));
 assert(!JSON.stringify(s.calls).includes('secret'));
 s.deny();const n=s.calls.length;for(let i=0;i<130;i++)s.tick();assert.equal(s.calls.length,n);
}
const s=setup();s.accept();s.details();s.details();s.videoHandlers.playing();s.videoHandlers.playing();
s.video.seconds=80;s.videoHandlers.timeupdate();s.videoHandlers.timeupdate();
s.video.ended=true;s.videoHandlers.ended();assert(!s.calls.some(c=>c[1]==='CommercialVideoComplete'));
s.video.seconds=100;s.videoHandlers.ended();s.videoHandlers.ended();
for(const name of ['GuideDetailsClick','CommercialVideoStart','CommercialVideo25','CommercialVideo50','CommercialVideo75','CommercialVideoComplete'])assert.equal(s.calls.filter(c=>c[1]===name).length,1);
const before=s.calls.length;vm.runInNewContext(source,s.context);assert.equal(s.calls.length,before);
assert(!/zr8o456m5y|1170663878695966/.test(source));
assert(source.includes("const clarityPolicyApproved = false"));
console.log('PASS: two routes, consent/revocation, deduplication, video milestones/seek, details, no Purchase/Lead/foreign IDs/PII.');
void (async () => {
 const s=setup(), payloads=[];
 s.context.localStorage={getItem:()=>null};
 s.context.sessionStorage={getItem:()=>null,setItem:()=>{}};
 s.context.crypto=require('node:crypto').webcrypto;
 s.context.document.cookie='';
 s.context.location.search='?utm_source=instagram&utm_term=private-health';
 s.context.window.fetch=async(url,options)=>{
   if(url==='/api/admin/session')return {ok:false};
   payloads.push(JSON.parse(options.body));return {ok:true};
 };
 s.accept();s.click();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(payloads.length,2);
 assert.equal(payloads.filter(p=>p.eventName==='cta_click'&&p.eventData.name==='CommercialCheckoutClick').length,1);
 const {validateAnalyticsEvent}=require('../server/analytics-event');
 for(const p of payloads){assert(validateAnalyticsEvent(p));assert.equal(p.utmSource,'instagram');assert(!JSON.stringify(p).includes('private-health'));}
 s.deny();s.details();await new Promise(resolve=>setImmediate(resolve));assert.equal(payloads.length,2);
 console.log('PASS: existing first-party API schema, opt-in payloads, sanitized origin, no health search terms, revocation.');
})().catch(error=>{console.error(error);process.exitCode=1});
// Vercel Web Analytics (Hobby): carrega só com data-vercel-enabled, consentimento e nas duas rotas.
{
 const enabledSource=source.replace("document.currentScript?.dataset.vercelEnabled === 'true'",'true');
 assert.notEqual(enabledSource,source);
 const run=(page)=>{
  const c=setup(page);
  const sc=c.scripts;return c;
 };
 for(const page of ['/caneta','/ebook']) {
  const off=setup(page);off.accept();assert(!off.scripts.some(s=>s.id==='reroute-commercial-vercel'));
 }
 for(const page of ['/caneta','/ebook']) {
  const scripts=[];
  const c=setup(page);
  // reexecuta com a variante habilitada no mesmo contexto isolado
  const ctx=c.context;delete ctx.window.__rerouteCommercialAnalytics;
  vm.runInNewContext(enabledSource,ctx);
  assert.equal(c.scripts.filter(s=>s.id==='reroute-commercial-vercel').length,0,'sem consentimento nao carrega');
  c.accept();c.accept();
  const v=c.scripts.filter(s=>s.id==='reroute-commercial-vercel');
  assert.equal(v.length,1);assert.equal(v[0].src,'/_vercel/insights/script.js');
  const bs=ctx.window.vaq.find(a=>a[0]==='beforeSend')[1];
  assert.equal(bs({url:'https://www.reroute.com.br'+page+'?utm_term=x&email=a@b.c#h'}).url,'https://www.reroute.com.br'+page);
  assert.equal(bs({url:'https://www.reroute.com.br/admin'}),null);
  assert.equal(bs({url:'https://www.reroute.com.br/'}),null);
  c.deny();assert.equal(bs({url:'https://www.reroute.com.br'+page}),null);
 }
 for(const page of ['/','/admin','/conheca']) {
  const c=setup(page);const ctx=c.context;vm.runInNewContext(enabledSource,ctx);
  assert(!c.scripts.some(s=>s.id==='reroute-commercial-vercel'));
 }
 console.log('PASS: Vercel Web Analytics only /caneta and /ebook, only after consent, one injection, beforeSend strips query/hash and blocks other paths and revoked consent (stub only).');
}
