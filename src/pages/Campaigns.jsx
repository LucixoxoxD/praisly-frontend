import { useState, useEffect, useCallback, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { authService } from '../services/api'
import { useToast } from '../components/Toast'
import { ChatLink } from '../components/Rewards'
import './Campaigns.css'

const base = '/api/campaigns'
const inIndia = ms => new Date(ms + 19800000).toISOString().slice(0,16)
const when = value => new Date(value).toLocaleString('en-IN', { timeZone:'Asia/Kolkata', day:'numeric', month:'short', year:'numeric', hour:'numeric', minute:'2-digit' })
const money = paise => (paise/100).toLocaleString('en-IN', {style:'currency', currency:'INR', maximumFractionDigits:2})
const codeProps = { required:true, maxLength:12, pattern:'[a-fA-F0-9]{12}', autoComplete:'off', placeholder:'12-character code' }
const phoneProps = { type:'tel', required:true, placeholder:'+91 98765 43210', maxLength:18 }
function explain(e) {
  const detail = e.response?.data?.detail
  return typeof detail === 'string' ? detail : detail?.[0]?.msg || 'Could not connect to campaigns. Try again.'
}

const strategy = {
  once: {label:'One-time offer', description:'Choose a customer segment for a single promotion.', sample:'Free brownie with any large coffee'},
  birthday: {label:'Birthday offer', description:'An annual birthday treat for subscribed customers.', sample:'Enjoy a free dessert on your birthday'},
  winback: {label:'Win-back', description:'Invite customers who have not visited for more than 30 days.', sample:'We miss you! Get 15% off your next visit'},
  first_visit: {label:'First-visit follow-up', description:'Encourage a second visit 3–14 days after their first verified visit.', sample:'Come back for 10% off your next purchase'},
  vip: {label:'VIP appreciation', description:'Reward recent customers with ₹10,000 or more in recorded spend.', sample:'A special 20% VIP offer, just for you'},
}
const audienceOptions = {all:'All subscribed customers',new:'New customers',returning:'Returning customers',regular:'Regular customers',vip:'VIP customers',at_risk:'At-risk customers',inactive:'Inactive customers',untracked:'No verified visits',repeat:'Repeat customers',needs_attention:'At risk or inactive'}
const retentionKinds = ['winback','first_visit','vip']

function Editor({ data, save, busy, close, initialKind='once', initialAudience='all' }) {
  const [kind,setKind] = useState(strategy[initialKind]?initialKind:'once')
  const [audience,setAudience] = useState(audienceOptions[initialAudience]?initialAudience:'all')
  const [offer,setOffer] = useState('')
  const [scheduled,setScheduled] = useState(false)
  const [start,setStart] = useState(() => inIndia(Date.now()+3600000))
  const [earliest] = useState(() => inIndia(Date.now()))
  const [days,setDays] = useState(7)
  const [automatic,setAutomatic] = useState(false)
  const birthday = kind === 'birthday', retention = retentionKinds.includes(kind)
  const count = data.audiences?.[kind==='once'?audience:kind] ?? data.members.filter(m=>!m.stopped_at && (!birthday || m.birthday)).length
  const duplicate = (birthday||retention) && data.campaigns.some(c=>c.active && c.kind===kind)
  const timed = scheduled || birthday || retention
  const targeted = retention || (kind==='once'&&audience!=='all')
  async function submit(e) {
    e.preventDefault()
    if (automatic && !window.confirm('Enable automatic WhatsApp delivery? Provider charges may apply.')) return
    const starts_at = timed ? start + ':00+05:30' : new Date().toISOString()
    await save('',{kind,audience:kind==='once'?audience:'all',offer,valid_days:Number(days),starts_at,automatic},'Campaign created',close)
  }
  return <form className="pc-card pc-stack" onSubmit={submit}>
    <div className="pc-line"><h2>New campaign</h2><button type="button" className="pc-link" onClick={close}>Cancel</button></div>
    <div className="pc-strategy-grid">{Object.entries(strategy).map(([k,info])=><button key={k} type="button" className="pc-choice pc-strategy"
      aria-pressed={kind===k} onClick={()=>setKind(k)}><strong>{info.label}</strong><small>{info.description}</small></button>)}</div>
    {kind==='once'&&<label>Audience<select aria-label="Audience" value={audience} onChange={e=>setAudience(e.target.value)}>{Object.entries(audienceOptions).map(([k,label])=><option value={k} key={k}>{label}</option>)}</select></label>}
    <div className="pc-audience"><strong>{count.toLocaleString('en-IN')}</strong><span>{birthday?'Subscribed customers with a birthday':'Subscribed customers currently matching'}<small>Actual sends depend on eligibility and cooldown at delivery.</small></span></div>
    {retention&&<p>{kind==='winback'?'One offer per verified lapse cycle. If the customer returns, a pending win-back is cancelled; a later lapse can qualify again.':'One offer per customer for this rule.'} The rule continues until you end it.</p>}
    <label>Offer and conditions<textarea required rows={3} maxLength={240} value={offer}
      placeholder={strategy[kind].sample} onChange={e=>setOffer(e.target.value)} /></label>
    {!birthday&&!retention && <label className="pc-check"><input type="checkbox" checked={scheduled} onChange={e=>setScheduled(e.target.checked)} />Schedule for later</label>}
    <div className="pc-pair">
      {timed && <label>Start (IST)<input type="datetime-local" value={start} required min={earliest} onChange={e=>setStart(e.target.value)} /></label>}
      <label>Coupon valid for (days)<input type="number" min="1" max="90" required value={days} onChange={e=>setDays(e.target.value)} /></label>
    </div>
    {data.sender&&data.sender===data.settings.phone ? <label className="pc-check"><input type="checkbox" checked={automatic}
      onChange={e=>setAutomatic(e.target.checked)} />Send automatically via WhatsApp Business Platform</label>
      : <p>Manual delivery · Offers queue automatically; open each prepared message in WhatsApp and tap Send.</p>}
    {targeted&&<p>Targeted and retention offers observe a 7-day cooldown after recent promotional handoffs. Automated retention sends run between 9 AM and 8 PM IST.</p>}
    <div className="pc-sample"><strong>{birthday?'Happy birthday':'Hi'}, Aanya!</strong>
      <div>{offer.trim() || 'Your offer will appear here.'}</div>
      <small>Each message includes a unique code, expiry and unsubscribe link.{automatic && ' Approved template wording may vary.'}</small></div>
    {duplicate && <p role="alert">End the existing {strategy[kind].label.toLowerCase()} rule before starting another.</p>}
    <button className="pc-btn" disabled={busy||duplicate||!offer.trim()||(!timed&&!count)}>{retention?'Start retention rule':timed?'Schedule campaign':'Prepare messages'}</button>
  </form>
}

function RedeemForm({save,busy}) {
  const request=useRef(null)
  return <form className="pc-card pc-stack" id="redeem-coupon" onSubmit={e=>{
    e.preventDefault()
    const form=e.currentTarget, {code,bill,receipt}=Object.fromEntries(new FormData(form))
    if(!request.current)request.current=crypto.randomUUID()
    save('/redeem',{code,receipt,request_id:request.current,bill_paise:bill!==''?Math.round(Number(bill)*100):null},
      'Purchase recorded and coupon redeemed',()=>{form.reset();request.current=null})
  }}>
    <h2>Redeem a coupon</h2>
    <p>One coupon per receipt. Use the same reference if the visit was already logged in Customers.</p>
    <label>Customer's code<input {...codeProps} name="code" /></label>
    <label>Receipt / visit reference<input name="receipt" required maxLength={80} placeholder="e.g. BILL-1042" /></label>
    <label>Final bill in ₹ (optional)<input name="bill" type="number" inputMode="decimal" min="0" max="1000000" step="0.01" /></label>
    <button disabled={busy} className="pc-btn">Redeem and record purchase</button>
    <Link to="/customers" className="pc-link">Check in without a coupon →</Link>
  </form>
}

function Settings({data,save,busy}) {
  return <form className="pc-card pc-stack" onSubmit={e=>{
    e.preventDefault()
    const values = new FormData(e.currentTarget)
    save('/settings',{enabled:values.has('enabled'),phone:values.get('phone')},'Rewards settings saved',null,'put')
  }}>
    <h2>Rewards signup</h2>
    <p>Customers can join from your existing QR page without leaving a review.</p>
    <label>Business WhatsApp number<input {...phoneProps} name="phone" readOnly={!!data.sender}
      defaultValue={data.sender || data.settings.phone || authService.getBusiness()?.phone || ''} /></label>
    <label className="pc-check"><input name="enabled" type="checkbox" defaultChecked={data.settings.enabled} />Enable signups and campaigns</label>
    <p>Turning this off pauses pending sends. Existing coupons stay redeemable.</p>
    <button disabled={busy} className="pc-btn pc-secondary">Save settings</button>
  </form>
}

function Members({data,save,busy}) {
  const [search,setSearch] = useState('')
  const rows = data.members.filter(m=>(m.name+' '+m.phone).toLowerCase().includes(search.trim().toLowerCase()))
  return <section className="pc-card pc-stack"><h2>Members</h2>
    <input aria-label="Find a member" type="search" placeholder="Search by name or mobile" value={search} onChange={e=>setSearch(e.target.value)} />
    {!rows.length && <p>{search?'No matching members.':'Confirmed signups will appear here.'}</p>}
    {rows.map(m=><div key={m.id} className="pc-row pc-line">
      <div><strong>{m.name}</strong><p>+{m.phone}{m.birthday && ' · Birthday ' + new Date('2000-'+m.birthday+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'long'})}</p></div>
      {m.stopped_at ? <span>Unsubscribed</span> : <button className="pc-link" disabled={busy} onClick={()=>{
        if(window.confirm('Stop offers for '+m.name+'?')) save('/members/'+m.id+'/stop',{},'Unsubscribed')
      }}>Unsubscribe</button>}
    </div>)}
  </section>
}

export default function Campaigns() {
  const [data,setData] = useState(null)
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const [tab,setTab] = useState('Offers')
  const [params,setParams] = useSearchParams()
  const [editing,setEditing] = useState(!!params.get('create'))
  const [intent,setIntent] = useState(()=>({kind:params.get('kind')||'once',audience:params.get('audience')||'all'}))
  const [preview,setPreview] = useState(null)
  const toast = useToast()
  const load = useCallback(async () => {
    try {
      const res = await api.get(base)
      setData(res.data)
      setError('')
      setPreview(null)
    } catch (e) { setError(explain(e)) }
  },[])
  useEffect(()=>{
    const controller = new AbortController()
    api.get(base, { signal:controller.signal }).then(res=>setData(res.data))
      .catch(e=>{ if (!controller.signal.aborted) setError(explain(e)) })
    return ()=>controller.abort()
  },[])
  async function save(path,body,success,done,method='post') {
    setBusy(true)
    try {
      await api[method](base+path,body)
      toast(success)
      done?.()
      await load()
    } catch(e) { toast(explain(e),'error') }
    finally { setBusy(false) }
  }
  async function showMessage(id) {
    setBusy(true)
    try {
      const res = await api.post(base+'/offers/'+id+'/preview')
      setPreview({id,...res.data})
    } catch(e) { toast(explain(e),'error') }
    finally { setBusy(false) }
  }
  if(error || !data) return <main className="pc pc-card pc-stack"><h1>Campaigns</h1>
    <p role="status">{error||'Loading rewards…'}</p>{error && <button className="pc-btn" onClick={load}>Retry</button>}</main>
  const enabled = data.settings.enabled && data.allowed
  const members = new Map(data.members.map(m=>[m.id,m]))
  const active = data.members.filter(m=>!m.stopped_at)
  const campaigns = new Map(data.campaigns.map(c=>[c.id,c]))
  const queue = data.offers.filter(o=>o.state==='ready' && o.expires>=data.today && campaigns.get(o.campaign_id)?.active)
  const redeemed = data.offers.filter(o=>o.redeemed_at)
  const stats = [['Subscribed',active.length],['Queued offers',queue.length],['Redeemed',redeemed.length],
    ['Coupon-linked bills',money(redeemed.reduce((sum,o)=>sum+Number(o.bill_paise||0),0))]]
  return <main className="pc pc-main pc-stack">
    <header className="pc-line"><div><h1>Campaigns</h1><p>{authService.getBusiness()?.business_name} · {data.sender?'WhatsApp connected':'Manual WhatsApp'}</p></div>
      <div className="pc-actions"><a href="#redeem-coupon" className="pc-link">Redeem coupon</a><button onClick={load} className="pc-link">Refresh</button>
        {enabled && !editing && <button className="pc-btn" onClick={()=>{setParams({});setIntent({kind:'once',audience:'all'});setTab('Offers');setEditing(true)}}>+ New campaign</button>}</div>
    </header>
    <section className="pc-stats">{stats.map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</section>
    <div className="pc-grid">
      <div className="pc-stack">
        {!enabled && <div className="pc-card pc-stack"><h2>{data.allowed?'Start your rewards club':'Campaigns paused'}</h2>
          <p>{data.allowed?'Save your WhatsApp number and enable signups to add rewards to your QR page.':'Renew access for this location to resume campaigns.'}</p></div>}
        {!editing && enabled && <section className="pc-card pc-stack pc-retention">
          <div className="pc-line"><h2>Bring customers back</h2><Link to="/customers" className="pc-link">Customer CRM →</Link></div>
          <div className="pc-retention-grid">{retentionKinds.map(k=><Link key={k} className="pc-retention-card" to={'/campaigns?create=1&kind='+k} onClick={()=>{setIntent({kind:k,audience:'all'});setTab('Offers');setEditing(true)}}>
            <strong>{strategy[k].label}</strong><span>{data.audiences?.[k]??0} eligible now</span><small>{strategy[k].description}</small>
          </Link>)}</div>
        </section>}
        {editing && enabled && <Editor data={data} save={save} busy={busy} initialKind={intent.kind} initialAudience={intent.audience} close={()=>{setEditing(false);setParams({})}} />}
        <nav aria-label="Campaign sections" className="pc-tabs">{['Offers','Outbox','Members'].map(t=>
          <button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}{t==='Outbox'?' ('+queue.length+')':''}</button>)}</nav>
        {tab==='Offers' && <section className="pc-card">
          {!data.campaigns.length && <div className="pc-empty"><h2>No campaigns yet</h2><p>Create a targeted promotion or start a retention rule.</p></div>}
          {data.campaigns.map(c=>{
            const items=data.offers.filter(o=>o.campaign_id===c.id)
            const count=state=>items.filter(o=>o.state===state).length
            const used=items.filter(o=>o.redeemed_at)
            const issued=items.filter(o=>['sent','accepted','unknown'].includes(o.state)||o.redeemed_at).length
            const bills=used.filter(o=>o.bill_paise!=null)
            const gross=bills.reduce((sum,o)=>sum+Number(o.bill_paise),0)
            const ended=!c.active || (c.kind==='once' && inIndia(Date.parse(c.starts_at)+(c.valid_days-1)*86400000).slice(0,10)<data.today)
            return <article className="pc-row pc-stack" key={c.id}>
              <div className="pc-line"><span className="pc-pill">{strategy[c.kind]?.label||c.kind} · {c.automatic?'Automatic':'Manual'}</span>
                {ended ? <span>Ended</span> : <button className="pc-link" disabled={busy} onClick={()=>{
                  if(window.confirm('End this campaign and cancel unsent offers? Existing issued coupons remain redeemable.')) save('/'+c.id+'/end',{},'Campaign ended')
                }}>End campaign</button>}</div>
              <h2>{c.offer}</h2>{c.kind==='once'&&<p>{audienceOptions[c.audience||'all']}</p>}<p>{when(c.starts_at)} IST · Coupon valid {c.valid_days} days{retentionKinds.includes(c.kind)?' · Ongoing rule':''}</p>
              <div className="pc-campaign-metrics"><div><small>Issued*</small><strong>{issued}</strong></div><div><small>Redeemed</small><strong>{used.length}</strong></div><div><small>Redemption rate</small><strong>{issued?Math.round(used.length/issued*100)+'%':'—'}</strong></div><div><small>Coupon-linked bills</small><strong>{money(gross)}</strong></div></div>
              <p>{new Set(used.map(o=>o.member_id)).size} distinct redeemers · {bills.length} recorded bills. *Issued includes sent, accepted, unknown and redeemed; not delivery confirmation. Recorded bills are not incremental revenue.</p>
              {(count('failed')+count('unknown')+count('sending'))>0 && <p>{count('failed')} failed · {count('unknown')} unknown · {count('sending')} sending</p>}
            </article>
          })}
        </section>}
        {tab==='Members' && <Members {...{data,save,busy}} />}
        {tab==='Outbox' && <section className="pc-card">
          {!queue.length && <p>No offers waiting to send.</p>}
          {queue.map(o=><article className="pc-row pc-stack" key={o.id}>
            <div className="pc-line"><strong>{members.get(o.member_id)?.name}</strong><span>Expires {o.expires}</span></div>
            <p>{campaigns.get(o.campaign_id)?.offer}</p>
            {campaigns.get(o.campaign_id)?.automatic ? <p>Queued for automatic sending</p> :
              preview?.id===o.id && enabled ? <>
                <div className="pc-sample">{preview.text}</div>
                <div className="pc-actions"><ChatLink message={preview}>Open WhatsApp</ChatLink>
                  <button disabled={busy} className="pc-btn pc-secondary" onClick={()=>save('/offers/'+o.id+'/sent',{},'Marked as sent')}>Mark as sent</button></div>
              </> : <button disabled={!enabled||busy} className="pc-btn pc-secondary" onClick={()=>showMessage(o.id)}>Preview message</button>}
          </article>)}
        </section>}
      </div>
      <aside className="pc-stack">
        {enabled && !data.sender && <form className="pc-card pc-stack" onSubmit={e=>{
          e.preventDefault()
          const form=e.currentTarget
          save('/confirm',Object.fromEntries(new FormData(form)),'Member confirmed',()=>form.reset())
        }}>
          <h2>Confirm a signup</h2><p>Use the JOIN code and sender’s number from their WhatsApp message. For STOP replies, unsubscribe them under Members.</p>
          <label>JOIN code<input {...codeProps} name="code" /></label>
          <label>Sender’s WhatsApp number<input {...phoneProps} name="phone" /></label>
          <button disabled={busy} className="pc-btn pc-secondary">Confirm member</button>
        </form>}
        <Settings key={data.settings.phone+String(data.settings.enabled)} {...{data,save,busy}} />
        <RedeemForm save={save} busy={busy} />
      </aside>
    </div>
  </main>
}
