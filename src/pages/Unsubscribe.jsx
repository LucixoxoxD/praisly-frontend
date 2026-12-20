import { useState } from 'react'
import api from '../services/api'
import './Campaigns.css'

export default function Unsubscribe() {
  const [state, setState] = useState('idle')
  async function stop() {
    setState('busy')
    try {
      await api.post('/api/campaigns/unsubscribe', { token: window.location.hash.slice(1) })
      setState('done')
    } catch { setState('error') }
  }
  return <main className="pc pc-public"><section className="pc-card pc-stack">
    <h1>{state === 'done' ? 'Unsubscribe request processed' : 'Stop WhatsApp offers?'}</h1>
    {state !== 'done' && <>
      <p>This stops promotional messages from the location that sent this offer.</p>
      {state === 'error' && <p role="alert">Could not unsubscribe. Try again or reply STOP on WhatsApp.</p>}
      <button disabled={state === 'busy'} onClick={stop} className="pc-btn">Unsubscribe</button>
    </>}
  </section></main>
}
