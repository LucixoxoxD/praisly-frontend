// Offline UI test: all API responses and customer identities are synthetic.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const path=require('node:path'), fs=require('node:fs'), assert=require('node:assert/strict')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try {
    const page=await browser.newPage({reducedMotion:'reduce',acceptDownloads:true})
    const errors=[], requests=[]
    const row={id:'customer-1',name:'Aanya Sharma',phone:'919876543210',birthday:'12-21',birthday_soon:true,consent:'subscribed',segment:'returning',visits:2,bills_recorded:2,spending_paise:185000,coupons_redeemed:1,phone_confirmed:true,created_at:'2026-12-01T10:00:00Z',joined_at:'2026-12-01T10:00:00Z',first_visit:'2026-12-02T10:00:00Z',last_visit:'2026-12-21T10:00:00Z'}
    const other={...row,id:'customer-2',name:'Kabir Mehta',phone:'919876543211',birthday:null,birthday_soon:false,consent:'not_subscribed',segment:'untracked',visits:0,bills_recorded:0,spending_paise:0,coupons_redeemed:0,phone_confirmed:false,joined_at:null,first_visit:null,last_visit:null}
    let mode='ok', rows=[row,other], summary={customers:2,subscribed:1,repeat:1,inactive:0,birthday_soon:1,spending_paise:185000}
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>{
      localStorage.setItem('praisly_token','test')
      localStorage.setItem('praisly_business',JSON.stringify({id:'test',business_name:'Bloom Coffee',onboarding_completed:true}))
    })
    const dist=path.resolve(process.env.BUILD_DIR||path.join(__dirname,'../dist'))
    await page.route('**/*',route=>{
      const req=route.request(),url=new URL(req.url()),p=url.pathname,m=req.method()
      if(p.startsWith('/api/')){
        const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,OPTIONS'}
        if(m==='OPTIONS')return route.fulfill({status:204,headers})
        if(p.startsWith('/api/customers')) requests.push({p,m,body:m==='POST'||m==='PATCH'?req.postDataJSON():null})
        if(p==='/api/customers/export')return route.fulfill({body:'name,phone\nAanya,919876543210\n',headers:{...headers,'content-type':'text/csv'}})
        if(p==='/api/customers/import')return route.fulfill({json:{inserted:1,skipped:0},headers})
        if(p.endsWith('/visits'))return route.fulfill({json:{id:'visit-3'},headers})
        if(p==='/api/customers'&&m==='POST')return route.fulfill({json:{id:'customer-2'},headers})
        if(p==='/api/customers'){
          if(mode==='error')return route.fulfill({status:503,json:{detail:'Customer storage is unavailable.'},headers})
          let filtered=rows.filter(r=>r.name.toLowerCase().includes((url.searchParams.get('q')||'').toLowerCase()))
          const seg=url.searchParams.get('segment')
          if(seg==='birthday_soon')filtered=filtered.filter(r=>r.birthday_soon)
          return route.fulfill({json:{customers:mode==='empty'?[]:filtered,total:mode==='empty'?0:filtered.length,summary,allowed:mode!=='readonly'},headers})
        }
        if(p==='/api/customers/customer-1'||p==='/api/customers/customer-2'){
          if(m==='PATCH')return route.fulfill({json:{ok:true},headers})
          const customer=p.endsWith('1')?row:other
          return route.fulfill({json:{customer,visits:customer.visits?[{id:'visit-1',source:'coupon',visited_at:row.last_visit,bill_paise:95000,receipt:null},{id:'visit-2',source:'staff',visited_at:row.first_visit,bill_paise:90000,receipt:'B1'}]:[]},headers})
        }
        return route.fulfill({json:{},headers})
      }
      if(url.origin!=='https://test.invalid')return route.abort()
      const f=req.isNavigationRequest()?path.join(dist,'index.html'):path.join(dist,p)
      return fs.existsSync(f)&&fs.statSync(f).isFile()?route.fulfill({path:f}):route.abort()
    })
    for(const width of [1440,768,375,320]){
      await page.setViewportSize({width,height:900})
      await page.goto('https://test.invalid/customers')
      await page.getByRole('button',{name:/Aanya Sharma/}).waitFor()
      assert.ok(await page.locator('.crm-page').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
      if(process.env.SHOTS&&(width===1440||width===375))await page.screenshot({path:path.join(process.env.SHOTS,'crm-'+width+'.png'),fullPage:true})
      await page.getByRole('button',{name:/Aanya Sharma/}).click()
      await page.getByText('Coupon redeemed',{exact:true}).waitFor()
      assert.ok(await page.locator('.crm-page').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
      if(process.env.SHOTS&&(width===1440||width===375))await page.screenshot({path:path.join(process.env.SHOTS,'crm-profile-'+width+'.png'),fullPage:true})
    }
    await page.getByRole('button',{name:'+ Record visit'}).click()
    await page.getByLabel('Bill amount').fill('250.50')
    await page.getByLabel('Receipt / visit reference',{exact:true}).fill('B3')
    await page.getByLabel('Coupon code (optional)').fill('ABCDEF123456')
    await page.getByLabel('I confirm this customer').check()
    await page.getByRole('button',{name:'Record verified visit',exact:true}).click()
    await page.getByRole('dialog').waitFor({state:'hidden'})
    const visit=requests.find(r=>r.p.endsWith('/visits')).body
    assert.equal(visit.bill_paise,25050);assert.equal(visit.receipt,'B3');assert.equal(visit.coupon_code,'ABCDEF123456');assert.ok(visit.request_id)
    await page.getByRole('button',{name:'Edit profile'}).click()
    await page.getByLabel('Full name').fill('Aanya S')
    await page.getByRole('button',{name:'Save changes'}).click()
    await page.getByRole('dialog').waitFor({state:'hidden'})
    await page.getByRole('button',{name:'+ Add customer'}).click()
    await page.getByLabel('Full name').fill('New Contact')
    await page.getByLabel('WhatsApp / mobile number').fill('9876543211')
    await page.getByLabel('I have permission to store this contact').check()
    await page.getByRole('dialog').getByRole('button',{name:'Add customer',exact:true}).click()
    await page.getByRole('dialog').waitFor({state:'hidden'})
    const add=requests.find(r=>r.p==='/api/customers'&&r.m==='POST').body
    assert.equal(add.confirmed,true);assert.equal(add.consent,undefined)
    await page.getByRole('button',{name:'Import CSV'}).click()
    await page.getByLabel('Choose CSV file').setInputFiles({name:'customers.csv',mimeType:'text/csv',buffer:Buffer.from('name,phone\nKabir,9876543211')})
    await page.getByLabel('I have permission to store these contacts').check()
    await page.getByRole('button',{name:'Import customers'}).click()
    await page.getByRole('dialog').waitFor({state:'hidden'})
    assert.equal(requests.find(r=>r.p==='/api/customers/import').body.confirmed,true)
    const downloaded=page.waitForEvent('download')
    await page.getByRole('button',{name:'Export CSV'}).click()
    assert.equal((await downloaded).suggestedFilename(),'praisly-customers.csv')
    await page.getByRole('searchbox',{name:'Search customers'}).fill('Kabir')
    await page.getByRole('button',{name:/Aanya Sharma/}).waitFor({state:'hidden'})
    await page.getByRole('button',{name:/Kabir Mehta/}).waitFor()
    mode='readonly';await page.reload();await page.getByText('Your subscription is inactive.',{exact:false}).waitFor()
    assert.ok(await page.getByRole('button',{name:'+ Add customer'}).isDisabled())
    mode='empty';await page.reload();await page.getByText('Build your customer directory',{exact:true}).waitFor()
    mode='error';await page.reload();await page.getByText('Customer storage is unavailable.',{exact:true}).waitFor()
    mode='ok';await page.getByRole('button',{name:'Retry',exact:true}).click();await page.getByRole('button',{name:/Aanya Sharma/}).waitFor()
    assert.deepEqual(errors,[]);console.log('CRM UI checks passed: desktop/mobile, profile, visit, edit, add, CSV import/export, search, read-only, empty, retry')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
