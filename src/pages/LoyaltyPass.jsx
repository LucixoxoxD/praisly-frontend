import {useEffect,useState} from 'react'
import Brand from '../components/Brand'
import StampCard from '../components/StampCard'
import api from '../services/api'
import './Campaigns.css'

export default function LoyaltyPass(){
  const [card,setCard]=useState(null),[error,setError]=useState(''),[rev,setRev]=useState(0)
  useEffect(()=>{
    const c=new AbortController()
    const token=window.location.hash.slice(1)
    const load=async()=>{
      try{
        const {data}=await api.post('/api/loyalty/pass',{token},{signal:c.signal})
        if(!c.signal.aborted){setCard(data);setError('')}
      }catch(e){
        if(c.signal.aborted)return
        setCard(null)
        setError(e.response?.status===422?'This link is incomplete. Ask for your card at the counter.':typeof e.response?.data?.detail==='string'?e.response.data.detail:'Could not load your stamps. Try again.')
      }
    }
    const refresh=()=>setRev(n=>n+1)
    const changed=()=>{setCard(null);refresh()}
    load()
    window.addEventListener('focus',refresh)
    window.addEventListener('hashchange',changed)
    return ()=>{c.abort();window.removeEventListener('focus',refresh);window.removeEventListener('hashchange',changed)}
  },[rev])
  return <main className="pc pc-stack ls-pass">
    <div className="pc-line"><Brand/><button className="pc-link" onClick={()=>setRev(n=>n+1)}>Refresh card</button></div>
    <h1>My loyalty card</h1>
    {error?<p role="alert">{error}</p>:card?<><StampCard card={card}/>
      <p>Show your card at the counter to choose a reward. Only the business can redeem stamps.</p>
      <p>Bookmark this private link. Anyone with it can see this card.</p></>:<p>Checking your stamps…</p>}
  </main>
}
