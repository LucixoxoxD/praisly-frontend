// Offline browser check of retention editor, segment deep links and unified redemption.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs')
const dist=process.env.BUILD_DIR||path.resolve(__dirname,'../dist')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage({reducedMotion:'reduce'}),calls=[],errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    localStorage.setItem('praisly_token','test')
    localStorage.setItem('praisly_business',JSON.stringify({id:'demo',business_name:'Bloom Coffee',onboarding_completed:true}))
  })
  const info={settings:{enabled:true,phone:'919876543210'},allowed:true,today:'2026-12-21',sender:null,
    audiences:{all:12,winback:4,first_visit:2,vip:3,birthday:5,new:3,regular:2,at_risk:2,inactive:2},
    members:[{id:'m',name:'Aanya',phone:'919876543211'}],
    campaigns:[{id:'c',kind:'winback',audience:'all',offer:'Come back for 15% off',starts_at:'2026-12-20T00:00:00Z',valid_days:7,active:true}],
    offers:[{id:'o',campaign_id:'c',member_id:'m',expires:'2026-12-26',state:'sent',redeemed_at:'2026-12-21T05:00:00Z',bill_paise:175000}]}
  await page.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url()),p=url.pathname
   if(p.startsWith('/api/')){
    const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PUT,OPTIONS'}
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers})
    if(req.method()==='POST')calls.push({p,body:req.postDataJSON()})
    return route.fulfill({json:p==='/api/campaigns'&&req.method()==='GET'?info:{ok:true},headers})
   }
   if(url.origin!=='https://test.invalid')return route.abort()
   const f=req.isNavigationRequest()?path.join(dist,'index.html'):path.join(dist,p)
   return fs.existsSync(f)&&fs.statSync(f).isFile()?route.fulfill({path:f}):route.abort()
  })
  for(const width of [1440,375,320]){
   await page.setViewportSize({width,height:900})
   await page.goto('https://test.invalid/campaigns')
   await page.getByRole('heading',{name:'Bring customers back'}).waitFor()
   await page.getByRole('link',{name:/First-visit follow-up/}).click()
   await page.getByRole('button',{name:/^First-visit follow-up/}).waitFor()
   assert.equal(await page.getByRole('button',{name:/^First-visit follow-up/}).getAttribute('aria-pressed'),'true')
   assert.ok(await page.locator('.pc-main').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
   if(process.env.SHOTS&&(width===1440||width===375))await page.screenshot({path:path.join(process.env.SHOTS,'retention-'+width+'.png'),fullPage:true})
   await page.getByLabel('Offer and conditions').fill('Second visit offer')
   await page.getByRole('button',{name:'Start retention rule'}).click()
   await page.getByRole('heading',{name:'Bring customers back'}).waitFor()
   assert.equal(calls.at(-1).body.kind,'first_visit');assert.equal(calls.at(-1).body.automatic,false)
  }
  await page.goto('https://test.invalid/campaigns?create=1&kind=once&audience=vip')
  await page.getByLabel('Audience',{exact:true}).waitFor()
  assert.equal(await page.getByLabel('Audience',{exact:true}).inputValue(),'vip')
  await page.getByLabel('Offer and conditions').fill('VIP deal')
  await page.getByRole('button',{name:'Prepare messages'}).click()
  await page.getByRole('heading',{name:'Bring customers back'}).waitFor()
  assert.equal(calls.at(-1).body.audience,'vip')
  await page.getByLabel("Customer's code").fill('ABCDEF123456')
  await page.getByLabel('Receipt / visit reference',{exact:true}).fill('BILL-42')
  await page.getByLabel(/Final bill/).fill('1000.50')
  await page.getByRole('button',{name:'Redeem and record purchase'}).click()
  const r=calls.at(-1);assert.equal(r.p,'/api/campaigns/redeem');assert.equal(r.body.receipt,'BILL-42');assert.equal(r.body.bill_paise,100050);assert.ok(r.body.request_id)
  assert.ok(await page.getByText('Redemption rate',{exact:true}).isVisible())
  assert.deepEqual(errors,[])
  console.log('Retention UI: rule presets, manual-mode creation, segment preselection, receipt redemption and responsive layout passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
