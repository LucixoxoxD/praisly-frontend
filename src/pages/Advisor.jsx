import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import './Advisor.css'

const dateTime = value => new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  timeZone: 'Asia/Kolkata',
}).format(new Date(value))
const shortDate = value => new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata',
}).format(new Date(value))
const n = value => Number(value).toLocaleString('en-IN')
const fmtRating = value => value == null ? '—' : Number(value).toFixed(1)
const pct = m => m.responses ? Math.round(m.positive / m.responses * 100) : null
const diff = (curr, prev, unit = '') => {
  if (curr == null || prev == null) return 'No comparison yet'
  const d = Math.round((curr-prev)*10)/10
  return d === 0 ? 'No change' : (d > 0 ? '+' : '−') + Math.abs(d) + unit + ' vs previous 7 days'
}
const statuses = {
  available: 'Generate a personalised AI action plan from these aggregate metrics.',
  saved: 'Your AI report is saved for today. A new report can be generated tomorrow.',
  fallback: 'AI was unavailable. These data-based recommendations are saved for today.',
  no_data: 'Collect your first feedback responses to unlock a more useful report.',
  unconfigured: 'AI recommendations are unavailable. Data-based guidance is still available.',
  demo: 'This demo shows data-based recommendations.',
  pending: 'A report was requested today. Refresh in a moment to check its status.',
  interrupted: 'The AI request may have been interrupted. Data-based advice is available now and you can generate a new report tomorrow.',
}

function Metric({ title, value, change, foot }) {
  return <article className="ad-metric">
    <h2>{title}</h2><strong>{value}</strong><p>{change}</p>
    <small>{foot}</small>
  </article>
}

function Themes({ themes }) {
  const max = Math.max(1, ...themes.map(t => Math.max(t.positive,t.lower_rated)))
  return <section className="ad-card">
    <div className="ad-section-header"><div><h2>What customers mention</h2>
      <p>Topic mentions in this period, grouped by feedback rating.</p></div></div>
    {!themes.length ? <p className="ad-empty">No recognised themes in this period. Read individual comments in Reviews.</p> :
      <>
        <div className="ad-legend"><span><i className="ad-green" />4–5 stars</span><span><i className="ad-amber" />1–3 stars</span></div>
        <div className="ad-themes">{themes.map(t => <div className="ad-theme" key={t.topic}>
          <strong>{t.label}</strong>
          <div className="ad-bars" aria-label={t.label + ': ' + t.positive + ' higher-rated mentions, ' + t.lower_rated + ' lower-rated mentions'}>
            {[['positive','ad-green'],['lower_rated','ad-amber']].map(([key,color]) => <div className="ad-bar-row" key={key}>
              <span className="ad-bar-track"><span className={color} style={{width: (t[key]/max*100)+'%'}} /></span>
              <span>{n(t[key])}</span>
            </div>)}
          </div>
        </div>)}</div>
      </>}
    <p className="ad-note">A response may mention several topics. Mentions are based on recognised words and do not establish sentiment or the cause of a rating.</p>
  </section>
}

function ActionPlan({ report }) {
  return <section className="ad-card">
    <div className="ad-section-header"><div><h2>Action plan for this week</h2>
      <p>{report.source === 'ai' ? 'AI suggestions based on the measured evidence.' : 'Suggestions based on your activity and feedback.'}</p></div>
      <span className="ad-pill">{report.source === 'ai' ? 'AI generated' : 'Data based'}</span></div>
    <div className="ad-actions">{report.actions.map((item,i) => <article className="ad-action" key={item.evidence_id}>
      <span className="ad-action-number">{i+1}</span><div>
        <h3>{item.action}</h3>
        <p className="ad-evidence"><b>Evidence</b> {item.evidence}</p>
        <p><b>Check progress</b> {item.success_check}</p>
      </div>
    </article>)}</div>
    <Link className="ad-link" to="/reviews">Explore customer feedback →</Link>
  </section>
}

export default function Advisor() {
  const [data,setData] = useState(null)
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(true)
  async function fetchReport(generate=false, signal) {
    setBusy(true); setError('')
    try {
      const response = generate
        ? await api.post('/api/advisor/generate', {}, { signal, timeout: 30000 })
        : await api.get('/api/advisor', { signal })
      if (!signal?.aborted) setData(response.data)
    } catch (e) {
      if (!signal?.aborted) setError(typeof e.response?.data?.detail === 'string' ? e.response.data.detail : 'Could not load your report. Please try again.')
    } finally { if (!signal?.aborted) setBusy(false) }
  }
  useEffect(() => {
    const controller = new AbortController()
    api.get('/api/advisor', { signal: controller.signal })
      .then(response => { if (!controller.signal.aborted) setData(response.data) })
      .catch(e => { if (!controller.signal.aborted) setError(typeof e.response?.data?.detail === 'string' ? e.response.data.detail : 'Could not load your report. Please try again.') })
      .finally(() => { if (!controller.signal.aborted) setBusy(false) })
    return () => controller.abort()
  }, [])
  if (!data) return <main className="ad-page"><h1>AI Business Advisor</h1><div className="ad-card" role="status">
    <p>{error || 'Preparing your weekly overview…'}</p>
    {error && <button type="button" className="ad-btn" disabled={busy} onClick={()=>fetchReport()}>Retry</button>}
  </div></main>
  const {report,status}=data, c=report.current,p=report.previous
  return <main className="ad-page">
    <div className="ad-heading">
      <div><h1>AI Business Advisor</h1><p>Understand customer feedback and decide what to improve this week.</p></div>
      <span className="ad-period">{shortDate(report.period_start)} – {shortDate(report.as_of)} · Last 7 days</span>
    </div>
    <section className="ad-summary">
      <div>
        <p className="ad-label">YOUR WEEKLY OVERVIEW</p>
        <h2>{!c.responses ? 'Build your first feedback baseline.' : c.lower_rated ? 'Turn customer feedback into action.' : 'Keep the good experiences coming.'}</h2>
        <p>{n(c.responses)} responses in the latest 7 days, compared with {n(p.responses)} in the preceding 7 days. {c.responses ? n(c.lower_rated)+' received 1–3 stars.' : 'Share your QR code to start gathering feedback.'}</p>
        <small>Report as of {dateTime(report.as_of)} IST · compared with the preceding 168 hours</small>
      </div>
      <div className="ad-generate">
        {['available','pending'].includes(status) &&
          <button type="button" className="ad-btn" onClick={()=>fetchReport(status==='available')} disabled={busy}>
            {busy ? 'Working…' : status==='available' ? 'Generate AI action plan' : 'Refresh report'}
          </button>}
        {['no_data','unconfigured','interrupted'].includes(status) && <button className="ad-secondary" onClick={()=>fetchReport()} disabled={busy}>Refresh data</button>}
        <p role="status">{statuses[status]}</p>
        {error && <p className="ad-error" role="alert">{error} <button className="ad-secondary" onClick={()=>fetchReport()} disabled={busy}>Retry</button></p>}
      </div>
    </section>
    <div className="ad-metrics">
      <Metric title="Feedback responses" value={n(c.responses)} change={diff(c.responses,p.responses)} foot="Recorded in Praisly"/>
      <Metric title="Average rating" value={fmtRating(c.average_rating)} change={diff(c.average_rating,p.average_rating)} foot="Out of 5 stars"/>
      <Metric title="Positive feedback" value={pct(c)==null?'—':pct(c)+'%'} change={diff(pct(c),pct(p),' pp')} foot="Share rated 4–5 stars"/>
      <Metric title="Google posting confirmations" value={n(c.posted_confirmations)} change={diff(c.posted_confirmations,p.posted_confirmations)} foot="Self-reported for responses in the period"/>
    </div>
    <div className="ad-columns"><ActionPlan report={report}/><Themes themes={report.themes}/></div>
    <p className="ad-note">Recommendations are starting points for your own judgment. This report covers feedback recorded in Praisly and does not measure total visits, sales, or verified Google reviews.</p>
  </main>
}
