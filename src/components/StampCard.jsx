import WorkspaceIcon from './WorkspaceIcon'
import '../pages/Loyalty.css'

function inr(paise) {
  return (paise/100).toLocaleString('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2})
}

export default function StampCard({card,preview=false}) {
  const {business,balance,goal,small_reward,big_reward,boost_days,minimum_paise,enabled}=card
  const next=balance<goal?goal:goal*2
  const deadline=card.boost_until && card.boost_until>=card.today && enabled
  const date=deadline&&new Date(card.boost_until+'T12:00:00+05:30').toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'Asia/Kolkata'})
  return <section className="ls-card" aria-label={preview?'Sample loyalty card':'Loyalty card'}>
    <div className="ls-face">
      <div className="ls-line"><span className="ls-business">{business}</span><WorkspaceIcon name="loyalty" size={25}/></div>
      <div className="ls-balance"><b>{balance}</b> {balance===1?'stamp':'stamps'}{preview&&<span>Preview</span>}</div>
      <div className="ls-stamps" style={{'--slots':goal}} aria-hidden="true">
        {Array.from({length:goal*2},(_,i)=><span key={i} className={i<balance?'ls-filled':''}>{(i+1)%goal===0?<WorkspaceIcon name="loyalty" size={17}/>:i<balance?'✦':i+1}</span>)}
      </div>
      <div className="ls-caption">{balance>=goal*2?'Both rewards unlocked. Choose your favourite.':balance>=goal?'Take your first reward or save '+(next-balance)+' more for the bigger one.':(next-balance)+' more to unlock your first reward'}</div>
    </div>
    <div className="ls-terms">
      {[[goal,small_reward],[goal*2,big_reward]].map(([cost,label])=><div key={cost} className="ls-prize">
        <span className={balance>=cost?'ls-available':''}>{cost} stamps</span><strong>{label}</strong>
        {balance>=cost&&<b>Ready</b>}
      </div>)}
      {enabled?<><p>Earn one stamp on your first qualifying purchase of {inr(minimum_paise)} or more each day (IST).</p>
        {!!boost_days&&<div className="ls-boost"><strong>✦ Comeback Boost</strong>
          {deadline?<span>{card.earned_today?'From tomorrow, return':'Return'} by {date} for <b>2 stamps</b> on your next qualifying purchase.</span>:<span>Return on another day within {boost_days} days of earning a stamp to earn <b>2 stamps</b> instead of one.</span>}</div>}</>:<p>Earning is paused. Your balance is saved.</p>}
    </div>
  </section>
}
