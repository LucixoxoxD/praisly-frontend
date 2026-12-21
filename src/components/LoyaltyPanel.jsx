import {useState,useEffect,useRef} from 'react'
import {Link} from 'react-router-dom'
import api from '../services/api'
import {useToast} from './Toast'
import '../pages/Loyalty.css'

function ShareCard({url,rotate,busy}){
  const ref=useRef(null)
  const [status,setStatus]=useState('')
  useEffect(()=>{
    let live=true
    const target=ref.current
    import('qr-code-styling').then(({default:QR})=>{
      if(!live)return
      new QR({width:192,height:192,margin:10,data:url,dotsOptions:{color:'#223926'}}).append(target)
    }).catch(()=>{if(live)setStatus('QR unavailable. Copy the private link instead.')})
    return ()=>{live=false;target.replaceChildren()}
  },[url])
  return <div className="pc-stack ls-share">
    <p>Let the customer scan this code to bookmark their private card.</p>
    <div ref={ref} className="ls-code" aria-label="Private card QR code"/>
    <button disabled={busy} className="pc-btn pc-secondary" onClick={async()=>{
      try{await navigator.clipboard.writeText(url);setStatus('Private link copied')}
      catch{setStatus('Use the link below to copy manually.')}
    }}>Copy private link</button>
    {status&&<p role="status">{status}</p>}
    <a className="pc-link" rel="noreferrer" target="_blank" href={url}>Open card</a>
    <button className="pc-link" disabled={busy} onClick={rotate}>Replace private link</button>
  </div>
}

export default function LoyaltyPanel({customer,allowed,reload}){
  const path='/api/loyalty/cards/'+customer.id
  const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  const [rev,setRev]=useState(0),[share,setShare]=useState(false)
  const toast=useToast()
  const retry=()=>{setError('');setRev(v=>v+1)}
  useEffect(()=>{
    const ctrl=new AbortController()
    api.get(path,{signal:ctrl.signal}).then(r=>{if(!ctrl.signal.aborted){setData(r.data);setError('')}})
      .catch(()=>{if(!ctrl.signal.aborted)setError('Could not load loyalty card.')})
    return ()=>ctrl.abort()
  },[path,reload,rev])
  const p=data?.program,c=data?.card
  async function act(action,question,message,extra={}){
    if(busy||!window.confirm(question))return
    setBusy(true)
    try{
      await api.post(path+action,{confirmed:true,...extra})
      toast(message);setShare(false);setData(null);retry()
    }catch(e){setError(typeof e.response?.data?.detail==='string'?e.response.data.detail:'Could not confirm the change. Refresh and check history before retrying.')}
    finally{setBusy(false)}
  }
  if(error)return <div className="ls-panel"><p role="alert">{error}</p><button className="pc-link" onClick={retry}>Refresh loyalty</button></div>
  if(!data)return <p>Loading loyalty…</p>
  if(!p)return <Link className="pc-link" to="/loyalty">Set up a loyalty card →</Link>
  const terms=c||p
  return <section aria-label="Customer loyalty" className="ls-panel pc-stack">
    <div className="pc-line"><h2>Loyalty</h2><Link to="/loyalty" className="pc-link">Programme</Link></div>
    {c&&<strong className="ls-total">{c.balance} {c.balance===1?'stamp':'stamps'}</strong>}
    {!p.enabled&&<p>Earning is paused.</p>}
    <p>One stamp per day on a bill of ₹{terms.minimum_paise/100} or more.{terms.boost_days>0&&' Return within '+terms.boost_days+' days for double stamps.'}</p>
    {['small','big'].map((tier,i)=>{
      const cost=(i+1)*terms.goal, label=terms[tier+'_reward']
      return <div className="ls-member" key={tier}><div><strong>{label}</strong><p>{cost} stamps</p></div>
        {c&&(c.balance>=cost?<button className="pc-btn" disabled={busy||!allowed} onClick={()=>act('/redeem',
          'Give '+customer.name+' “'+label+'” now and deduct '+cost+' stamps? Confirm the customer’s identity first.',
          'Reward redeemed',{tier,revision:c.revision,request_id:crypto.randomUUID()})}>Redeem</button>:<span>{cost-c.balance} to go</span>)}</div>
    })}
    {!c&&p.enabled&&<><p>Ask the customer before joining. Marketing consent stays separate.</p>
      <button className="pc-btn" disabled={!allowed||busy} onClick={()=>act('','Has '+customer.name+' agreed to join this loyalty programme? Stamps start with the next qualifying receipt.','Card created')}>Enrol customer</button></>}
    {c&&<>
      <button className="pc-btn pc-secondary" onClick={()=>setShare(v=>!v)} aria-expanded={share}>{share?'Hide card link':'Show private QR'}</button>
      {share&&<ShareCard busy={busy} url={window.location.origin+'/card#'+c.token} rotate={()=>act('/rotate','Invalidate the old link? The customer will need to scan the new code.','Old link invalidated')}/>}
      <details><summary>Stamp history</summary>
        {!data.history.length&&<p>No stamps yet. Record a qualifying bill to get started.</p>}
        {data.history.map((event,i)=><div key={i} className="ls-member"><div>{event.reward|| (event.delta===2?'Comeback Boost':'Qualifying visit')}<p>{new Date(event.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</p></div><strong>{event.delta>0?'+':''}{event.delta}</strong></div>)}
      </details>
    </>}
  </section>
}
