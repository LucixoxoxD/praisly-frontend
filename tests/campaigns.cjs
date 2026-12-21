// Offline production-bundle smoke test. Intercept all network requests before navigation.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const path=require('node:path'), assert=require('node:assert/strict')
const dist=process.env.BUILD_DIR || path.resolve(__dirname,'../dist')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try {
  const page=await browser.newPage()
  page.setDefaultTimeout(4000)
  const errors=[], calls=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   localStorage.setItem('praisly_token','test')
   localStorage.setItem('praisly_business',JSON.stringify({id:'demo',business_name:'Test Café',onboarding_completed:true}))
  })
  const info={settings:{enabled:true,phone:'919876543210'},allowed:true,today:'2026-12-20',sender:null,audiences:{all:1,birthday:1,winback:1,first_visit:1,vip:1},
   members:[{id:'m',name:'Maya',phone:'919876543211',birthday:'02-29'}],
   campaigns:[{id:'c',kind:'once',offer:'Free coffee',starts_at:'2026-12-20T00:00:00Z',valid_days:7,active:true}],
   offers:[{id:'o',campaign_id:'c',member_id:'m',expires:'2026-12-26',state:'ready'}]}
  await page.route('**/*',route=>{
   const req=route.request(), url=new URL(req.url()), p=url.pathname
   if(p.startsWith('/api/')){
    let data={}
    if(req.method()==='POST') calls.push([p,req.postDataJSON()])
    if(p==='/api/campaigns' && req.method()==='GET') data=info
    if(p==='/api/review/demo') data={business_name:'Test Café',quick_tags:[]}
    if(p==='/api/campaigns/club/demo') data=req.method()==='GET'?{name:'Test Café',enabled:true}:{phone:info.settings.phone,text:'JOIN ABCDEF123456'}
    if(p.endsWith('/preview')) data={phone:'919876543211',text:'Ready to send'}
    if(p.endsWith('/sent')) info.offers[0].state='sent'
    return route.fulfill({json:data,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PUT,OPTIONS'}})
   }
   if(url.origin!=='https://test.invalid') return route.abort()
   if(req.isNavigationRequest())return route.fulfill({path:path.join(dist,'index.html')})
   if(p.startsWith('/assets/'))return route.fulfill({path:path.join(dist,p)})
   return route.abort()
  })
  const button=name=>page.getByRole('button',{name,exact:true})
  for(const width of [1360,375]){
   await page.setViewportSize({width,height:850})
   await page.goto('https://test.invalid/campaigns')
   await button('+ New campaign').click()
   await page.getByRole('button',{name:/^Birthday offer/}).click()
   await page.getByLabel('Offer and conditions').fill('Free dessert')
   await page.waitForSelector('.pc-main')
   assert.ok(await page.locator('.pc-main').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'layout overflow')
   if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,width+'.png')})
   await button('Schedule campaign').click()
   await button('+ New campaign').waitFor()
   assert.equal(calls.at(-1)[1].kind,'birthday')
   assert.equal(calls.at(-1)[1].automatic,false)
  }
  await button('Outbox (1)').click()
  await button('Preview message').click()
  assert.match(await page.getByText('Open WhatsApp',{exact:true}).getAttribute('href'),/^https:\/\/wa.me\//)
  await button('Mark as sent').click()
  await button('Outbox (0)').waitFor()
  await page.goto('https://test.invalid/review/demo')
  await page.locator('summary').click()
  await page.getByLabel('First name').fill('Maya')
  await page.getByLabel('Birthday month').selectOption('02')
  await page.getByLabel('Birthday day').selectOption('29')
  await button('Continue to WhatsApp').click()
  assert.ok(!calls.some(([p])=>p.includes('/club/')))
  await page.getByRole('checkbox').check()
  await button('Continue to WhatsApp').click()
  await page.getByText('Confirm on WhatsApp').waitFor()
  assert.equal(calls.at(-1)[1].birthday,'02-29')
  await page.goto('https://test.invalid/unsubscribe#abc')
  await button('Unsubscribe').click()
  await page.getByText('Unsubscribe request processed').waitFor()
  assert.deepEqual(errors,[])
  console.log('Campaign browser checks passed on desktop and mobile')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
