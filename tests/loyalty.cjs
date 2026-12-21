// Synthetic merchant and customer. All network requests are intercepted.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const path=require('node:path'), assert=require('node:assert/strict'),fs=require('node:fs')
const dist=process.env.BUILD_DIR||path.resolve(__dirname,'../dist')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage({reducedMotion:'reduce'}),errors=[]
  page.setDefaultTimeout(6000)
  const biz={id:'test',business_name:'Bloom Coffee',onboarding_completed:true}
  const c={id:'c1',name:'Test Customer',phone:'919876543210',visits:3,bills_recorded:3,spending_paise:190000,segment:'returning',consent:'not_subscribed',coupons_redeemed:0}
  let program=null,card=null,history=[]
  const token='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  page.on('pageerror',e=>errors.push(e.message))
  page.on('dialog',dialog=>dialog.accept())
  await page.addInitScript(b=>{
   if(location.pathname==='/card'){localStorage.clear();return}
   localStorage.setItem('praisly_token','test')
   localStorage.setItem('praisly_business',JSON.stringify(b))
  },biz)
  await page.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url()),p=url.pathname,m=req.method()
   if(p.startsWith('/api/')){
    const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PUT,OPTIONS'}
    if(m==='OPTIONS')return route.fulfill({status:204,headers})
    let json={},status=200
    if(p==='/api/loyalty'){
      if(m==='PUT')program=req.postDataJSON()
      else json={program,business:biz.business_name,allowed:true,members:card?1:0,ready:card?.balance>=5?1:0,boosts:1,redeemed:0,shortlist:card?[{...card,customer_id:c.id,name:c.name}]:[]}
    }else if(p==='/api/customers')json={customers:[c],summary:{customers:1},allowed:true,total:1}
    else if(p==='/api/customers/c1')json={customer:c,visits:[]}
    else if(p==='/api/loyalty/cards/c1'){
      if(m==='POST'){assert.deepEqual(req.postDataJSON(),{confirmed:true});card={...program,balance:0,revision:0,token}}
      else json={program,card,history}
    }else if(p.endsWith('/c1/redeem')){
      const data=req.postDataJSON()
      assert.equal(data.tier,'small');assert.equal(data.revision,3);assert.ok(data.request_id)
      card.balance-=card.goal;card.revision++
      history=[{delta:-5,reward:'Free hot drink',created_at:'2026-12-21T00:00:00Z'}]
    }else if(p.endsWith('/c1/rotate'))card.token='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
    else if(p==='/api/loyalty/pass'){
      assert.equal(req.headers().authorization,undefined)
      if(req.postDataJSON().token!==card.token){status=404;json={detail:'Card replaced'}}
      else json={...program,business:biz.business_name,balance:card.balance,boost_until:'2026-12-24',today:'2026-12-21',earned_today:false}
    }
    return route.fulfill({json,status,headers})
   }
   if(url.origin!=='https://test.invalid')return route.abort()
   const f=req.isNavigationRequest()?path.join(dist,'index.html'):path.join(dist,p)
   return fs.existsSync(f)&&fs.statSync(f).isFile()?route.fulfill({path:f}):route.abort()
  })
  const go=p=>page.goto('https://test.invalid'+p)
  const button=name=>page.getByRole('button',{name,exact:true})
  const snap=async name=>{
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
    if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'loyalty-'+name+'.png'),fullPage:true})
  }
  await page.setViewportSize({width:1440,height:960});await go('/loyalty')
  await button('Salon').click();assert.equal(await page.locator('select').first().inputValue(),'4')
  await button('Café').click();await snap('setup')
  await button('Activate loyalty').click();await page.getByText('Enrol a customer',{exact:true}).waitFor()
  assert.equal(program.goal,5);assert.equal(program.minimum_paise,20000)
  await page.getByRole('link',{name:'Open customers'}).click()
  await page.getByRole('button',{name:/Test Customer/}).click()
  await button('Enrol customer').click();await button('Show private QR').click()
  await page.locator('.ls-code canvas').waitFor()
  const link=await page.getByRole('link',{name:'Open card'}).getAttribute('href')
  assert.equal(link,'https://test.invalid/card#'+token)
  card.balance=6;card.revision=3
  for(const width of [375,320]){
    await page.setViewportSize({width,height:820});await page.goto(link)
    await page.getByText('Free hot drink',{exact:true}).waitFor()
    await snap('card-'+width)
    assert.equal(await page.getByText(/Test Customer/).count(),0)
  }
  await go('/loyalty');await page.getByRole('link',{name:/Test Customer/}).click()
  await button('Redeem').click();await page.getByText('1 stamp',{exact:true}).waitFor()
  await button('Show private QR').click();await button('Replace private link').click()
  await button('Show private QR').waitFor()
  await page.goto(link);await page.getByText('Card replaced',{exact:true}).waitFor()
  assert.deepEqual(errors,[])
  console.log('Loyalty UI passed: setup, CRM enrolment, QR, public card, milestones, redemption and rotated link')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
