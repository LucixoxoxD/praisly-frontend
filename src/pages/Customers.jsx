import { useEffect, useRef, useState } from 'react'
import LoyaltyPanel from '../components/LoyaltyPanel'
import { Link } from 'react-router-dom'
import api, { authService } from '../services/api'
import { useToast } from '../components/Toast'
import WorkspaceIcon from '../components/WorkspaceIcon'
import './Campaigns.css'
import './Customers.css'

const base = '/api/customers'
const segments = { all:'All customers', untracked:'No verified visits', new:'New', returning:'Returning', regular:'Regular', vip:'VIP', at_risk:'At risk', inactive:'Inactive', birthday_soon:'Birthday in 7 days', repeat:'Repeat customers', needs_attention:'Needs attention' }
const consents = { all:'All consent statuses', subscribed:'Subscribed', unsubscribed:'Unsubscribed', not_subscribed:'Not subscribed' }
const money = n => (Number(n || 0)/100).toLocaleString('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2})
const num = n => Number(n || 0).toLocaleString('en-IN')
const day = d => d ? new Date(d).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'}) : '—'
const birthday = d => d ? new Date('2000-'+d+'T12:00:00+05:30').toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'long'}) : 'Not recorded'
const mobile = p => '+'+p.slice(0,2)+' '+p.slice(2,7)+' '+p.slice(7)
const errorText = e => {
  const d = e.response?.data?.detail
  return typeof d === 'string' ? d : Array.isArray(d) ? d[0]?.msg || 'Check the fields and try again.' : 'Could not connect to Customer CRM. Try again.'
}
function download(content, name) {
  const url = URL.createObjectURL(content)
  const a = document.createElement('a')
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function Badge({ value, type='segment' }) {
  return <span className={'crm-badge crm-'+value}>{(type==='segment'?segments:consents)[value] || value}</span>
}
function Avatar({ name }) {
  return <span className="crm-avatar" aria-hidden="true">{name.trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()}</span>
}

function Dialog({ title, close, busy, children }) {
  const ref = useRef(null)
  useEffect(()=>{
    const el = ref.current
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog ref={ref} className="crm-dialog pc" aria-label={title} onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <div className="pc-line"><h2>{title}</h2><button type="button" aria-label="Close dialog" className="crm-close" disabled={busy} onClick={close}>×</button></div>
    {children}
  </dialog>
}
function ContactForm({ customer, save, busy }) {
  return <form className="pc-stack" onSubmit={e=>{
    e.preventDefault()
    const f=new FormData(e.currentTarget)
    const body={name:f.get('name'),birthday:f.get('birthday')||null}
    save(customer?'patch':'post',customer?'/'+customer.id:'',customer?body:{...body,phone:f.get('phone'),confirmed:f.has('confirmed')},customer?'Profile updated':'Customer added')
  }}>
    <label>Full name<input name="name" required maxLength={60} defaultValue={customer?.name||''} placeholder="e.g. Aanya Sharma" /></label>
    <label>WhatsApp / mobile number<input name="phone" type="tel" required maxLength={30} readOnly={!!customer} defaultValue={customer?mobile(customer.phone):''} placeholder="+91 98765 43210" /></label>
    <label>Birthday (optional)<input name="birthday" placeholder="MM-DD" pattern="[0-9]{2}-[0-9]{2}" maxLength={5} defaultValue={customer?.birthday||''} /></label>
    <p>Month and day only. No birth year needed.</p>
    {!customer&&<label className="pc-check"><input name="confirmed" type="checkbox" required/>I have permission to store this contact. Adding a customer does not subscribe them to offers.</label>}
    <button className="pc-btn" disabled={busy}>{customer?'Save changes':'Add customer'}</button>
  </form>
}
function ImportForm({ save, busy }) {
  const [file,setFile]=useState(null)
  const [error,setError]=useState('')
  return <form className="pc-stack" onSubmit={async e=>{
    e.preventDefault()
    const confirmed=new FormData(e.currentTarget).has('confirmed')
    if(!file||file.size>120000){setError('Choose a CSV file under 120 KB.');return}
    try { await save('post','/import',{csv_text:await file.text(),confirmed},null) }
    catch {setError('Could not read this file.')}
  }}>
    <p>Import up to 500 customers with columns name, phone and optional birthday (MM-DD). Existing numbers are skipped; contacts are never automatically subscribed.</p>
    <button type="button" className="pc-link" onClick={()=>download(new Blob(['name,phone,birthday\r\n'],{type:'text/csv'}),'customer-import-template.csv')}>Download CSV template</button>
    <label>Choose CSV file<input type="file" required accept=".csv,text/csv" onChange={e=>{setError('');setFile(e.target.files[0])}} /></label>
    <label className="pc-check"><input name="confirmed" type="checkbox" required/>I have permission to store these contacts. I understand marketing requires a separate opt-in.</label>
    {error&&<p role="alert">{error}</p>}
    <button className="pc-btn" disabled={busy}>{busy?'Importing…':'Import customers'}</button>
  </form>
}
function VisitForm({ customer, save, busy }) {
  const request=useRef(null)
  return <form className="pc-stack" onSubmit={e=>{
    e.preventDefault()
    const f=new FormData(e.currentTarget)
    if(!request.current)request.current=crypto.randomUUID()
    save('post','/'+customer.id+'/visits',{request_id:request.current,bill_paise:f.get('amount')===''?null:Math.round(Number(f.get('amount'))*100),receipt:f.get('receipt'),coupon_code:f.get('coupon_code')||null,confirmed:f.has('confirmed')},'Purchase recorded')
  }}>
    <p>Check in {customer.name} and record the bill. Use the original receipt to attach a coupon to a previous purchase without counting it twice.</p>
    <p>For loyalty members, enter the bill amount. Only the first qualifying receipt each day earns stamps.</p>
    <label>Bill amount (₹, optional)<input type="number" min="0" max="1000000" step="0.01" name="amount" placeholder="e.g. 650" /></label>
    <label>Receipt / visit reference<input name="receipt" required maxLength={80} placeholder="Unique bill or visit number" /></label>
    <label>Coupon code (optional)<input name="coupon_code" pattern="[A-Fa-f0-9]{12}" maxLength={12} placeholder="12-character coupon code" autoComplete="off" /></label>
    <label className="pc-check"><input name="confirmed" type="checkbox" required/>I confirm this customer actually visited and this receipt identifies this purchase.</label>
    <button className="pc-btn" disabled={busy}>Record verified visit</button>
  </form>
}

export default function Customers() {
  const [data,setData]=useState(null), [error,setError]=useState(''), [loading,setLoading]=useState(true)
  const [q,setQ]=useState(''), [segment,setSegment]=useState('all'), [consent,setConsent]=useState('all'), [page,setPage]=useState(1)
  const [reload,setReload]=useState(0), [id,setId]=useState(()=>new URLSearchParams(window.location.search).get('customer')||null), [detail,setDetail]=useState(null), [detailError,setDetailError]=useState('')
  const [modal,setModal]=useState(null), [formError,setFormError]=useState(''), [busy,setBusy]=useState(false), [exporting,setExporting]=useState(false)
  const toast=useToast()
  const profileRef=useRef(null)
  const location=authService.getBusiness()?.business_name
  const refresh=()=>setReload(n=>n+1)
  const selectSegment=s=>{setSegment(s);setPage(1);setId(null)}
  const selectCustomer=customerId=>{if(customerId===id)return;setDetail(null);setDetailError('');setId(customerId)}
  const open=m=>{setFormError('');setModal(m)}
  const close=()=>{setModal(null);setFormError('')}
  useEffect(()=>{
    const controller=new AbortController()
    const t=setTimeout(async()=>{
      setLoading(true);setError('')
      try {
        const {data:result}=await api.get(base,{params:{q,segment,consent,page,page_size:25},signal:controller.signal})
        if(!controller.signal.aborted)setData(result)
      }catch(e){if(!controller.signal.aborted)setError(errorText(e))}
      finally{if(!controller.signal.aborted)setLoading(false)}
    },180)
    return ()=>{clearTimeout(t);controller.abort()}
  },[q,segment,consent,page,reload])
  useEffect(()=>{
    if(!id)return
    const controller=new AbortController()
    api.get(base+'/'+id,{signal:controller.signal}).then(({data:result})=>{
      if(!controller.signal.aborted){setDetail(result);setDetailError('')}
    }).catch(e=>{if(!controller.signal.aborted)setDetailError(errorText(e))})
    return ()=>controller.abort()
  },[id,reload])
  useEffect(()=>{
    if(id&&window.matchMedia('(max-width:1300px)').matches)profileRef.current?.scrollIntoView({block:'start'})
  },[id])
  async function save(method,path,body,message){
    if(busy)return
    setBusy(true);setFormError('')
    try{
      const {data:result}=await api[method](base+path,body)
      toast(message||`Imported ${result.inserted} customers; skipped ${result.skipped} duplicates.`)
      close();refresh()
      if(modal==='add'){setQ('');setSegment('all');setConsent('all');setPage(1);selectCustomer(result.id)}
    }catch(e){setFormError(errorText(e))}
    finally{setBusy(false)}
  }
  async function exportCsv(){
    setExporting(true)
    try{
      const {data:blob}=await api.get(base+'/export',{params:{q,segment,consent},responseType:'blob'})
      download(blob,'praisly-customers.csv')
      toast('Customer export downloaded')
    }catch(e){
      let msg=errorText(e)
      if(e.response?.data instanceof Blob){try{msg=JSON.parse(await e.response.data.text()).detail||msg}catch{/* keep fallback */}}
      toast(msg,'error')
    }finally{setExporting(false)}
  }
  const summary=data?.summary, customer=detail?.customer
  const stats=summary&&[
    ['Customers',summary.customers,'all','customers'],
    ['Subscribed',summary.subscribed,'consent','campaigns'],
    ['Repeat customers',summary.repeat,'repeat','reviews'],
    ['Need attention',summary.inactive,'needs_attention','advisor'],
    ['Upcoming birthdays',summary.birthday_soon,'birthday_soon','customers'],
  ]
  return <main className="pc crm-page">
    <header className="crm-header">
      <div><h1>Customers</h1><p>Know who comes back, what they spend, and when to reconnect.{location&&<span className="crm-location"> · {location}</span>}</p></div>
      <div className="crm-actions">
        <Link className="pc-btn pc-secondary" to="/loyalty">Loyalty</Link>
        <button className="pc-btn pc-secondary" onClick={refresh} disabled={loading}>Refresh</button>
        <button className="pc-btn pc-secondary" disabled={!data?.allowed} onClick={()=>open('import')}>Import CSV</button>
        <button className="pc-btn pc-secondary" disabled={!data||exporting} onClick={exportCsv}>{exporting?'Exporting…':'Export CSV'}</button>
        <button className="pc-btn" disabled={!data?.allowed} onClick={()=>open('add')}>+ Add customer</button>
      </div>
    </header>
    {error&&<section className="pc-card pc-line"><p role="alert">{error}</p><button className="pc-btn pc-secondary" onClick={refresh}>Retry</button></section>}
    {!data&&loading&&<section className="pc-card" aria-live="polite">Loading customer directory…</section>}
    {stats&&<>
      {!data.allowed&&<section className="crm-note">Your subscription is inactive. You can view and export customers; <Link to="/billing">renew to add or edit records.</Link></section>}
      <section className="crm-stats" aria-label="Customer overview">{stats.map(([label,n,filter,icon])=><button key={label} className="crm-stat" onClick={()=>{
        if(filter==='consent'){setConsent('subscribed');selectSegment('all')}
        
        else{setConsent('all');selectSegment(filter)}
      }}><span><WorkspaceIcon name={icon} size={17}/>{label}</span><strong>{num(n)}</strong>{filter==='repeat'&&<small>2+ verified visits</small>}{filter==='needs_attention'&&<small>30+ days since last visit</small>}</button>)}</section>
      <section className="crm-note"><span><strong>Recorded customer spend</strong> {money(summary.spending_paise)} </span><span>Campaign opt-ins sync automatically. <Link to="/campaigns">Manage marketing consent →</Link></span></section>
      <div className={'crm-split'+(id?' crm-selected':'')}>
        <section className="pc-card crm-directory">
          <div className="pc-line"><h2>Customer directory</h2>{data.allowed&&consent!=='unsubscribed'&&consent!=='not_subscribed'&&<Link className="pc-link" title="Campaign audience includes all eligible subscribed customers in the selected segment; search filters are not included." to={segment==='birthday_soon'?'/campaigns?create=1&kind=birthday':'/campaigns?create=1&kind=once&audience='+segment}>Create campaign for segment →</Link>}<p>{num(data.total)} customers{loading?' · Updating…':''}</p></div>
          <div className="crm-filters">
            <input aria-label="Search customers" type="search" placeholder="Search name or mobile" value={q} maxLength={80} onChange={e=>{setQ(e.target.value);setPage(1);setId(null)}}/>
            <select aria-label="Customer segment" value={segment} onChange={e=>selectSegment(e.target.value)}>{Object.entries(segments).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
            <select aria-label="Marketing consent" value={consent} onChange={e=>{setConsent(e.target.value);setPage(1);setId(null)}}>{Object.entries(consents).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
          </div>
          {data.customers.length?<div className="crm-list">
            <div className="crm-list-head"><span>Customer</span><span>Segment / consent</span><span>Visits / spend</span><span>Last visit</span></div>
            {data.customers.map(c=><button key={c.id} className="crm-row" aria-pressed={id===c.id} onClick={()=>selectCustomer(c.id)}>
              <span className="crm-person"><Avatar name={c.name}/><span><strong>{c.name}</strong><small>{mobile(c.phone)}</small>{c.birthday_soon&&<small className="crm-bday">Birthday soon</small>}</span></span>
              <span className="crm-status"><Badge value={c.segment}/><Badge value={c.consent} type="consent"/></span>
              <span><strong>{num(c.visits)} visits</strong><small>{c.bills_recorded?money(c.spending_paise):'No bills recorded'}</small></span>
              <span className="crm-last">{day(c.last_visit)} <span aria-hidden="true">›</span></span>
            </button>)}
          </div>:<div className="crm-empty"><WorkspaceIcon name="customers" size={34}/><h2>{q||segment!=='all'||consent!=='all'?'No matching customers':'Build your customer directory'}</h2><p>{q||segment!=='all'||consent!=='all'?'Try another search or filter.':'Confirmed rewards signups appear here automatically. You can also add or import contacts.'}</p>{data.allowed&&!q&&segment==='all'&&consent==='all'&&<button className="pc-btn" onClick={()=>open('add')}>Add your first customer</button>}</div>}
          <footer className="pc-line crm-pagination"><p>Page {page} of {Math.max(1,Math.ceil(data.total/25))}</p><div className="crm-actions"><button className="pc-btn pc-secondary" disabled={page===1||loading} onClick={()=>setPage(p=>p-1)}>Previous</button><button className="pc-btn pc-secondary" disabled={page*25>=data.total||loading} onClick={()=>setPage(p=>p+1)}>Next</button></div></footer>
          <details className="crm-legends"><summary>How segments work</summary><p>New = 1 verified visit; Returning = 2–4; Regular = 5+. VIP = ₹10,000+ in recorded spend. At risk = last visit over 30 days ago; Inactive = over 60 days. Recency overrides spend and visit count. Contacts without confirmed visits are untracked.</p></details>
        </section>
        {id&&<section className="pc-card pc-stack crm-detail" ref={profileRef} aria-label="Customer profile">
          <div className="pc-line"><h2>Customer profile</h2><button className="crm-close" aria-label="Close profile" onClick={()=>setId(null)}>×</button></div>
          {detailError?<><p role="alert">{detailError}</p><button className="pc-btn pc-secondary" onClick={refresh}>Retry profile</button></>:!customer?<p>Loading profile…</p>:<>
            <div className="crm-person crm-person-large"><Avatar name={customer.name}/><div><h2>{customer.name}</h2><p>{mobile(customer.phone)}</p><div className="crm-actions"><Badge value={customer.segment}/><Badge value={customer.consent} type="consent"/></div></div></div>
            <div className="crm-info"><div><small>Birthday</small><strong>{birthday(customer.birthday)}</strong></div><div><small>Phone</small><strong>{customer.phone_confirmed?'Confirmed via rewards':'Not verified'}</strong></div><div><small>First verified visit</small><strong>{day(customer.first_visit)}</strong></div><div><small>Last verified visit</small><strong>{day(customer.last_visit)}</strong></div></div>
            <div className="crm-metrics"><div><small>Visits</small><strong>{num(customer.visits)}</strong></div><div><small>Recorded spend</small><strong>{money(customer.spending_paise)}</strong></div><div><small>Coupons</small><strong>{num(customer.coupons_redeemed)}</strong></div></div>
            <p>{num(customer.bills_recorded)} recorded bills · spend excludes visits without a bill.</p>
            <div className="crm-actions"><button className="pc-btn" disabled={!data.allowed} onClick={()=>open('visit')}>+ Record visit</button><button className="pc-btn pc-secondary" disabled={!data.allowed} onClick={()=>open('edit')}>Edit profile</button></div>
            <LoyaltyPanel key={customer.id} customer={customer} allowed={data.allowed} reload={reload} />
            <h2>Activity</h2>
            <div className="crm-timeline">{detail.visits.map(v=><div className="crm-event" key={v.id}><i/><div><strong>{v.source==='coupon'?'Coupon redeemed':'Staff-confirmed visit'}</strong><small>{day(v.visited_at)}{v.receipt?' · '+v.receipt:''}</small></div><strong>{v.bill_paise===null?'—':money(v.bill_paise)}</strong></div>)}
              {!detail.visits.length&&<p>No verified visits yet.</p>}
              {customer.stopped_at&&<p>Unsubscribed {day(customer.stopped_at)}</p>}
              {customer.joined_at&&<p>Rewards opt-in {day(customer.joined_at)}</p>}
              <p>Contact added {day(customer.created_at)}</p>
              {customer.visits>100&&<p>Showing the latest 100 visit events.</p>}
            </div>
          </>}
        </section>}
      </div>
    </>}
    {modal&&<Dialog title={{add:'Add customer',import:'Import customers',edit:'Edit profile',visit:'Record verified visit'}[modal]} busy={busy} close={close}>
      {formError&&<p role="alert" className="crm-form-error">{formError}</p>}
      {modal==='import'?<ImportForm save={save} busy={busy}/>:modal==='visit'?<VisitForm customer={customer} save={save} busy={busy}/>:<ContactForm customer={modal==='edit'?customer:null} save={save} busy={busy}/>}
    </Dialog>}
  </main>
}
