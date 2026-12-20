import { useEffect, useState } from 'react'
import api from '../services/api'
import '../pages/Campaigns.css'

export function ChatLink({ message, children }) {
  return <a className="pc-btn pc-chat" target="_blank" rel="noopener noreferrer"
    href={'https://wa.me/' + message.phone + '?text=' + encodeURIComponent(message.text)}>{children}</a>
}

export default function Rewards({ businessId }) {
  const [club, setClub] = useState(null)
  const [message, setMessage] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [month, setMonth] = useState('')
  const url = '/api/campaigns/club/' + businessId
  useEffect(() => {
    let current = true
    api.get(url).then(({ data }) => { if (current && data.enabled) setClub(data) }).catch(() => {
      // Rewards availability must never prevent customers from reviewing.
    })
    return () => { current = false }
  }, [url])
  if (!club) return null

  async function prepare(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const day = form.get('day')
    if (!!month !== !!day) return setError('Choose both a day and month, or leave both blank.')
    setBusy(true)
    setError('')
    try {
      const result = await api.post(url, { name: form.get('name').trim(), consent: form.has('consent'),
        birthday: month ? month + '-' + day : null })
      setMessage(result.data)
    } catch (err) {
      setError(err.response?.status === 429 ? 'Please try again later.' : 'Could not prepare your signup. Check your details and try again.')
    } finally { setBusy(false) }
  }

  return <details className="pc pc-join">
    <summary>Join {club.name} rewards</summary>
    {message ? <div className="pc-stack">
      <p>Send the prepared JOIN message within 24 hours to confirm your number. You can close this page afterwards.</p>
      <ChatLink message={message}>Confirm on WhatsApp</ChatLink>
      <button className="pc-link" onClick={() => setMessage(null)}>Start again</button>
    </div> : <form className="pc-stack" onSubmit={prepare}>
      <p>Get occasional offers and a birthday treat. Joining is optional and independent of your review.</p>
      <label>First name<input name="name" autoComplete="given-name" maxLength={60} required pattern=".*\S.*" /></label>
      <fieldset><legend>Birthday (optional)</legend><div className="pc-pair">
        <select aria-label="Birthday month" value={month} onChange={e => setMonth(e.target.value)}>
          <option value="">Month</option>
          {Array.from({ length: 12 }, (_, i) => <option key={i} value={String(i+1).padStart(2,'0')}>
            {new Date(2000,i,1).toLocaleString('en-IN',{month:'long'})}</option>)}
        </select>
        <select name="day" aria-label="Birthday day" key={month}>
          <option value="">Day</option>
          {Array.from({ length: new Date(2000, Number(month) || 1, 0).getDate() }, (_, i) =>
            <option key={i}>{String(i+1).padStart(2,'0')}</option>)}
        </select>
      </div></fieldset>
      <label className="pc-check"><input type="checkbox" name="consent" required />
        <span>I agree to receive occasional WhatsApp offers from {club.name}, including birthday offers if provided. Reply STOP to opt out.</span></label>
      <p>Your WhatsApp number is shared when you send JOIN. <a href="/privacy" target="_blank" rel="noreferrer">Privacy policy</a></p>
      {error && <p role="alert">{error}</p>}
      <button className="pc-btn" disabled={busy}>{busy ? 'Preparing…' : 'Continue to WhatsApp'}</button>
    </form>}
  </details>
}
