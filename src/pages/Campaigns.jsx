import { useState, useEffect, useCallback } from 'react'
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

function Editor({ data, save, busy, close }) {
  const [kind,setKind] = useState('once')
  const [offer,setOffer] = useState('')
  const [scheduled,setScheduled] = useState(false)
  const [start,setStart] = useState(() => inIndia(Date.now()+3600000))
  const [earliest] = useState(() => inIndia(Date.now()))
  const [days,setDays] = useState(7)
  const [automatic,setAutomatic] = useState(false)
  const birthday = kind === 'birthday'
  const count = data.members.filter(m=>!m.stopped_at && (!birthday || m.birthday)).length
  const duplicate = birthday && data.campaigns.some(c=>c.active && c.kind==='birthday')
  const timed = scheduled || birthday
  async function submit(e) {
    e.preventDefault()
    if (automatic && !window.confirm('Schedule automatic WhatsApp messages? Provider charges may apply.')) return
    const starts_at = timed ? start + ':00+05:30' : new Date().toISOString()
    await save('',{kind,offer,valid_days:Number(days),starts_at,automatic},'Campaign created',close)
  }
  return <form className="pc-card pc-stack" onSubmit={submit}>
    <div className="pc-line"><h2>New campaign</h2><button type="button" className="pc-link" onClick={close}>Cancel</button></div>
    <div className="pc-pair">{['once','birthday'].map(k=><button key={k} type="button" className="pc-choice"
      aria-pressed={kind===k} onClick={()=>setKind(k)}>{k==='once'?'One-time offer':'Birthday offer'}</button>)}</div>
    <p>{birthday ? 'Every year on each member’s birthday, starting from your selected date.' : 'For everyone subscribed when the campaign starts.'} {count} eligible now.</p>
    <label>Offer and conditions<textarea required rows={3} maxLength={240} value={offer}
      placeholder="Free brownie with any large coffee" onChange={e=>setOffer(e.target.value)} /></label>
    {!birthday && <label className="pc-check"><input type="checkbox" checked={scheduled} onChange={e=>setScheduled(e.target.checked)} />Schedule for later</label>}
    <div className="pc-pair">
      {timed && <label>Start (IST)<input type="datetime-local" value={start} required min={earliest} onChange={e=>setStart(e.target.value)} /></label>}
      <label>Valid for (days)<input type="number" min="1" max="90" required value={days} onChange={e=>setDays(e.target.value)} /></label>
    </div>
    {data.sender===data.settings.phone ? <label className="pc-check"><input type="checkbox" checked={automatic}
      onChange={e=>setAutomatic(e.target.checked)} />Send automatically via WhatsApp Business Platform</label>
      : <p>Manual delivery · Open each prepared message in WhatsApp and tap Send.</p>}
    <div className="pc-sample"><strong>{birthday?'Happy birthday':'Hi'}, Aanya!</strong>
      <div>{offer.trim() || 'Your offer will appear here.'}</div>
      <small>Each message includes a unique code, expiry and unsubscribe link.{automatic && ' Approved template wording may vary.'}</small></div>
    {duplicate && <p role="alert">End the existing birthday campaign before starting another.</p>}
    <button className="pc-btn" disabled={busy||duplicate||!offer.trim()||(!timed&&!count)}>{timed?'Schedule campaign':'Prepare messages'}</button>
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
  const [editing,setEditing] = useState(false)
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
  const stats = [['Subscribed',active.length],['Ready to send',queue.length],['Redeemed',redeemed.length],
    ['Recorded bills',money(redeemed.reduce((sum,o)=>sum+(o.bill_paise||0),0))]]
  return <main className="pc pc-main pc-stack">
    <header className="pc-line"><div><h1>Campaigns</h1><p>{authService.getBusiness()?.business_name} · {data.sender?'WhatsApp connected':'Manual WhatsApp'}</p></div>
      <div className="pc-actions"><button onClick={load} className="pc-link">Refresh</button>
        {enabled && !editing && <button className="pc-btn" onClick={()=>{setTab('Offers');setEditing(true)}}>+ New campaign</button>}</div>
    </header>
    <section className="pc-stats">{stats.map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</section>
    <div className="pc-grid">
      <div className="pc-stack">
        {!enabled && <div className="pc-card pc-stack"><h2>{data.allowed?'Start your rewards club':'Campaigns paused'}</h2>
          <p>{data.allowed?'Save your WhatsApp number and enable signups to add rewards to your QR page.':'Renew access for this location to resume campaigns.'}</p></div>}
        {editing && enabled && <Editor data={data} save={save} busy={busy} close={()=>setEditing(false)} />}
        <nav aria-label="Campaign sections" className="pc-tabs">{['Offers','Outbox','Members'].map(t=>
          <button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}{t==='Outbox'?' ('+queue.length+')':''}</button>)}</nav>
        {tab==='Offers' && <section className="pc-card">
          {!data.campaigns.length && <div className="pc-empty"><h2>No campaigns yet</h2><p>Create a birthday offer or schedule a one-time promotion.</p></div>}
          {data.campaigns.map(c=>{
            const items=data.offers.filter(o=>o.campaign_id===c.id)
            const count=state=>items.filter(o=>o.state===state).length
            const ended=!c.active || (c.kind==='once' && inIndia(Date.parse(c.starts_at)+(c.valid_days-1)*86400000).slice(0,10)<data.today)
            return <article className="pc-row pc-stack" key={c.id}>
              <div className="pc-line"><span className="pc-pill">{c.kind==='birthday'?'Birthday · Yearly':'One-time'} · {c.automatic?'Automatic':'Manual'}</span>
                {ended ? <span>Ended</span> : <button className="pc-link" disabled={busy} onClick={()=>{
                  if(window.confirm('End this campaign and cancel unsent offers?')) save('/'+c.id+'/end',{},'Campaign ended')
                }}>End campaign</button>}</div>
              <h2>{c.offer}</h2><p>{when(c.starts_at)} IST · Valid for {c.valid_days} days</p>
              <p>{count('sent')} marked sent · {count('accepted')} accepted by WhatsApp · {items.filter(o=>o.redeemed_at).length} redeemed</p>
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
        <form className="pc-card pc-stack" onSubmit={e=>{
          e.preventDefault()
          const form=e.currentTarget
          const {code,bill}=Object.fromEntries(new FormData(form))
          save('/redeem',{code,bill_paise:bill ? Math.round(Number(bill)*100) : null},'Coupon redeemed',()=>form.reset())
        }}>
          <h2>Redeem a coupon</h2>
          <label>Customer’s code<input {...codeProps} name="code" /></label>
          <label>Final bill in ₹ (optional)<input name="bill" type="number" inputMode="decimal" min="0" max="1000000" step="0.01" /></label>
          <button disabled={busy} className="pc-btn">Redeem once</button>
        </form>
      </aside>
    </div>
  </main>
}
