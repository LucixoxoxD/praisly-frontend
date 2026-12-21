// Offline bundle smoke test; no database, provider or customer contact.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const path = require('node:path'), assert = require('node:assert/strict')
const fs = require('node:fs')
;(async () => {
  const browser = await chromium.launch({channel:'chrome',headless:true})
  try {
    const page = await browser.newPage({reducedMotion:'reduce'})
    const errors=[], requests=[]
    const report={as_of:'2026-12-21T10:00:00Z',period_start:'2026-12-14T10:00:00Z',
      previous_start:'2026-12-07T10:00:00Z',source:'data',business_type:'restaurant',
      current:{responses:27,average_rating:4.2,positive:21,lower_rated:6,posted_confirmations:10},
      previous:{responses:20,average_rating:4.0,positive:15,lower_rated:5,posted_confirmations:7},
      themes:[{topic:'speed',label:'Wait time & speed',positive:8,lower_rated:5},{topic:'quality',label:'Quality',positive:13,lower_rated:1}],
      actions:[{evidence_id:'speed',action:'Time orders during your busiest hour and test one improvement.',evidence:'5 lower-rated responses mentioned wait time & speed.',success_check:'Compare mentions next week.'},
        {evidence_id:'strength',action:'Repeat the service habits that customers appreciate.',evidence:'13 higher-rated responses mentioned quality.',success_check:'Check positive mentions next week.'}]}
    let mode='available'
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>{
      localStorage.setItem('praisly_token','test')
      localStorage.setItem('praisly_business',JSON.stringify({id:'test',business_name:'Bloom Coffee',onboarding_completed:true}))
    })
    const dist=path.resolve(process.env.BUILD_DIR || path.join(__dirname,'../dist'))
    await page.route('**/*',route=>{
      const req=route.request(),url=new URL(req.url()),p=url.pathname
      if(p.startsWith('/api/')){
        const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'}
        if(req.method()==='OPTIONS')return route.fulfill({status:204,headers})
        if(p==='/api/advisor/generate'){
          requests.push(p);mode='saved'
          return route.fulfill({json:{report:{...report,source:'ai'},status:mode},headers})
        }
        if(p==='/api/advisor'){
          if(mode==='error')return route.fulfill({status:503,json:{detail:'Advisor storage is unavailable.'},headers})
          const blank=mode==='no_data'
          return route.fulfill({json:{report:{...report,source:mode==='saved'?'ai':'data',...(blank?{current:{responses:0,average_rating:null,positive:0,lower_rated:0,posted_confirmations:0},themes:[]}: {})},status:mode},headers})
        }
        return route.fulfill({json:{},headers})
      }
      if(url.origin!=='https://test.invalid')return route.abort()
      const f=req.isNavigationRequest()?path.join(dist,'index.html'):path.join(dist,p)
      return fs.existsSync(f)&&fs.statSync(f).isFile()?route.fulfill({path:f}):route.abort()
    })
    for(const width of [1360,768,375,320]){
      await page.setViewportSize({width,height:880})
      await page.goto('https://test.invalid/advisor')
      await page.getByRole('heading',{name:'Action plan for this week'}).waitFor()
      assert.ok(await page.locator('.ad-page').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
      assert.ok(await page.getByText('5 lower-rated responses mentioned wait time & speed.',{exact:false}).isVisible())
      if(process.env.SHOTS && (width===1360||width===375))await page.screenshot({path:path.join(process.env.SHOTS,'advisor-'+width+'.png'),fullPage:true})
    }
    await page.getByRole('button',{name:'Generate AI action plan'}).click()
    await page.getByText('AI generated',{exact:true}).waitFor()
    assert.equal(requests.length,1)
    assert.equal(await page.getByRole('button',{name:'Generate AI action plan'}).count(),0)
    mode='no_data';await page.reload()
    await page.getByText('Build your first feedback baseline.',{exact:true}).waitFor()
    await page.getByRole('button',{name:'Refresh data'}).click()
    mode='error';await page.reload()
    await page.getByText('Advisor storage is unavailable.',{exact:true}).waitFor()
    mode='available';await page.getByRole('button',{name:'Retry'}).click()
    await page.getByRole('heading',{name:'Action plan for this week'}).waitFor()
    assert.deepEqual(errors,[])
    console.log('Advisor UI: desktop, mobile, generation, no data and retry passed')
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1})
