import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { useToast } from '../components/Toast'
import StampCard from '../components/StampCard'
import './Campaigns.css'
import './Loyalty.css'

const defaults={goal:5,boost_days:7,minimum_paise:20000,small_reward:'Free hot drink',big_reward:'Breakfast for two',enabled:true}
const presets=[
  ['Café',defaults],
  ['Salon',{goal:4,boost_days:30,minimum_paise:50000,small_reward:'Complimentary hair spa upgrade',big_reward:'Free haircut'}],
  ['Restaurant',{goal:5,boost_days:14,minimum_paise:40000,small_reward:'Dessert on the house',big_reward:'Free main course'}]
]
const base='/api/loyalty'
function Setup({data,onSaved,cancel}) {
  const [form,setForm]=useState(data.program||defaults)
  const [amount,setAmount]=useState(String(form.minimum_paise/100))
  const [busy,setBusy]=useState(false),[error,setError]=useState('')
  const change=values=>setForm(old=>({...old,...values}))
  const minimum=Math.round(Number(amount)*100)
  const submit=async e=>{
    e.preventDefault()
    if(!form.small_reward.trim()||!form.big_reward.trim())return setError('Enter both rewards.')
    setBusy(true)
    try{
      await api.put(base,{...form,minimum_paise:minimum})
      onSaved()
    }catch(e){setError(typeof e.response?.data?.detail==='string'?e.response.data.detail:'Could not save the programme. Check the terms and retry.')}
    finally{setBusy(false)}
  }
  return <div className="ls-grid">
    <form onSubmit={submit} className="pc-card pc-stack ls-setup">
      <div className="pc-line"><h2>{data.program?'Edit programme':'Create your stamp card'}</h2>{data.program&&<button className="pc-link" type="button" onClick={cancel}>Cancel</button>}</div>
      <div><p>Start with a preset or customise the rewards.</p>
        <div className="ls-actions">{presets.map(([label,values])=><button type="button" className="pc-choice" key={label} onClick={()=>{change({...values,enabled:form.enabled});setAmount(String(values.minimum_paise/100))}}>{label}</button>)}</div>
      </div>
      <div className="pc-pair">
        <label>Minimum bill (₹)<input required type="number" value={amount} min="1" max="1000000" step="0.01" onChange={e=>setAmount(e.target.value)} /></label>
        <label>First milestone<select value={form.goal} onChange={e=>change({goal:Number(e.target.value)})}>{[3,4,5,6,7,8].map(n=><option key={n} value={n}>{n} stamps</option>)}</select></label>
      </div>
      <label>Reward at {form.goal} stamps<input required maxLength={80} value={form.small_reward} onChange={e=>change({small_reward:e.target.value})}/></label>
      <label>Reward at {form.goal*2} stamps<input required maxLength={80} value={form.big_reward} onChange={e=>change({big_reward:e.target.value})}/></label>
      <label>Comeback Boost<select value={form.boost_days} onChange={e=>change({boost_days:Number(e.target.value)})}>{[0,3,7,14,30].map(n=><option key={n} value={n}>{n?'Double stamps for returns within '+n+' days':'Off'}</option>)}</select></label>
      <label className="pc-check"><input type="checkbox" checked={form.enabled} onChange={e=>change({enabled:e.target.checked})}/>Enable enrolment and earning at this location</label>
      {data.members>0&&<p>New terms apply to future cards. Existing members keep their rewards and earning rules. Pausing stops earning for everyone and keeps redemption available.</p>}
      {error&&<p role="alert">{error}</p>}
      <button disabled={busy||!data.allowed} className="pc-btn">{busy?'Saving…':data.program?'Save programme':form.enabled?'Activate loyalty':'Save paused programme'}</button>
    </form>
    <StampCard card={{...form,business:data.business,minimum_paise:minimum||100,balance:form.goal-1}} preview/>
  </div>
}

export default function Loyalty(){
  const [data,setData]=useState(null),[error,setError]=useState(''),[rev,setRev]=useState(0),[edit,setEdit]=useState(false)
  const toast=useToast()
  useEffect(()=>{
    const c=new AbortController()
    api.get(base,{signal:c.signal}).then(r=>{if(!c.signal.aborted){setData(r.data);setError('')}}).catch(e=>{
      if(!c.signal.aborted)setError(typeof e.response?.data?.detail==='string'?e.response.data.detail:'Could not load loyalty. Please retry.')
    })
    return ()=>c.abort()
  },[rev])
  const refresh=()=>setRev(n=>n+1)
  const p=data?.program
  return <main className="pc pc-stack ls-main">
    <header className="pc-line"><div><h1>Loyalty</h1><p>Let customers pick a perk now or save stamps for a bigger reward.</p></div>
      {data&&!edit&&p&&<div className="ls-actions"><button className="pc-btn pc-secondary" onClick={refresh}>Refresh</button><button className="pc-btn pc-secondary" disabled={!data.allowed} onClick={()=>setEdit(true)}>Edit programme</button><Link className="pc-btn" to="/customers">Open customers</Link></div>}</header>
    {error&&<div className="pc-line pc-card"><p role="alert">{error}</p><button className="pc-btn" onClick={refresh}>Retry</button></div>}
    {!data&&!error&&<p>Loading loyalty…</p>}
    {data&&!data.allowed&&<p>Renew your subscription to manage this programme.</p>}
    {data&&(edit||!p)&&<Setup data={data} cancel={()=>setEdit(false)} onSaved={()=>{toast('Programme saved');setEdit(false);refresh()}}/>}
    {data&&p&&!edit&&<>
      <div className="pc-stats">{[['Members',data.members],['Ready to redeem',data.ready],['Bonus visits',data.boosts],['Rewards claimed',data.redeemed]].map(([name,n])=><div key={name}><span>{name}</span><strong>{n}</strong></div>)}</div>
      <div className="ls-grid">
        <section className="pc-stack">
          <div className="pc-card pc-stack"><h2>{p.enabled?'Enrol a customer':'Earning paused'}</h2>
            <p>{p.enabled?'Open a customer profile and ask if they want a card before recording their purchase. They can scan their private QR code to see progress without downloading an app.':'Existing members keep their stamps. Edit the programme to resume earning.'}</p>
            <Link className="pc-link" to="/customers">Find a customer →</Link>
          </div>
          <div className="pc-card pc-stack"><h2>At the next milestone</h2><p>Members with a reward ready or one stamp to go. Showing up to 12.</p>
            {!data.shortlist.length&&<p>Qualifying receipts will move members closer to their first reward.</p>}
            {data.shortlist.map(r=><Link className="ls-member" key={r.customer_id} to={'/customers?customer='+r.customer_id}><strong>{r.name}</strong><span>{r.balance} stamps · {r.balance>=r.goal?'Ready':'One to go'} →</span></Link>)}
          </div>
        </section>
        <StampCard preview card={{...p,business:data.business,balance:p.goal}}/>
      </div>
    </>}
  </main>
}
