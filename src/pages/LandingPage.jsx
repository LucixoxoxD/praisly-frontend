import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./LandingPage.css";
import HeroScene from "../components/HeroScene";
import ProductTour from "../components/ProductTour";
import marketing from "../content/marketing.json";
import CustomerFlowDemo from "../components/CustomerFlowDemo";
import Brand from "../components/Brand";
import BrandMark from "../components/BrandMark";

function Arrow({ diagonal = false }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={diagonal ? "M6 18 18 6M6 6h12v12" : "M4 12h15m-6-6 6 6-6 6"}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Spark({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 100 100"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="m50 0 8 33 28-19-19 28 33 8-33 8 19 28-28-19-8 33-8-33-28 19 19-28L0 50l33-8-19-28 28 19Z" />
    </svg>
  );
}

function Stars() {
  return (
    <span className="pw-stars" aria-label="5 out of 5 stars">
      ★★★★★
    </span>
  );
}

function DecorativeQR() {
  return (
    <svg
      viewBox="0 0 25 25"
      className="pw-qr"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <rect width="25" height="25" fill="#fffcf4" />
      <g fill="#242720">
        {[
          [2, 2],
          [16, 2],
          [2, 16],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <rect x={x} y={y} width="7" height="7" rx=".5" />
            <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fffcf4" />
            <rect x={x + 2} y={y + 2} width="3" height="3" />
          </g>
        ))}
        {Array.from({ length: 169 }, (_, i) => {
          const x = 2 + (i % 13) * 1.6;
          const y = 2 + Math.floor(i / 13) * 1.6;
          return !(
            (x < 10 && y < 10) ||
            (x > 14 && y < 10) ||
            (x < 10 && y > 14)
          ) && (i * 7 + Math.floor(i / 13)) % 5 < 3 ? (
            <rect key={i} x={x} y={y} width="1.5" height="1.5" />
          ) : null;
        })}
      </g>
    </svg>
  );
}

const chapters = [
  {
    label: "Invite feedback",
    title: "Your QR code.\nReady to share.",
    text: "Download your business QR code, print it for your counter or tables, or share your review link directly.",
    word: "hello.",
  },
  {
    label: "Help with words",
    title: "Less staring at\na blank page.",
    text: "Customers describe their experience. An optional AI-assisted draft helps them get started; they edit the words and decide whether to publish on Google.",
    word: "lovely.",
  },
  {
    label: "See the activity",
    title: "Feedback you can\nlearn from.",
    text: "Review activity, private feedback, and nearby competitor comparisons. A clearer view of your business.",
    word: "closer.",
  },
];

function Showcase() {
  const [active, setActive] = useState(0);
  const tabs = useRef([]);
  function onTabKey(event, index) {
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % 3
        : event.key === "ArrowLeft"
          ? (index + 2) % 3
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? 2
              : null;
    if (next !== null) {
      event.preventDefault();
      setActive(next);
      tabs.current[next]?.focus();
    }
  }
  return (
    <section
      className="pw-showcase"
      id="experience"
      aria-labelledby="pw-experience-title"
    >
      <div className="pw-wrap">
        <div className="pw-section-top">
          <span className="pw-kicker">01 / THE PRAISLY EXPERIENCE</span>
          <span className="pw-tiny">
            SMALL INTERACTIONS. LASTING IMPRESSIONS.
          </span>
        </div>
        <div className="pw-showcase-heading">
          <h2 id="pw-experience-title">
            From an invitation
            <br />
            <em>to honest feedback.</em>
          </h2>
          <Spark />
        </div>
        <div
          className="pw-chapter-tabs"
          style={{ "--chapter": active }}
          role="tablist"
          aria-label="Explore the Praisly experience"
        >
          <span className="pw-tab-ink" aria-hidden="true" />
          {chapters.map((chapter, i) => (
            <button
              key={chapter.label}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              role="tab"
              id={`pw-tab-${i}`}
              aria-selected={active === i}
              aria-controls="pw-chapter-panel"
              tabIndex={active === i ? 0 : -1}
              onKeyDown={(e) => onTabKey(e, i)}
              onClick={() => setActive(i)}
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
              {chapter.label}
              <Arrow diagonal />
            </button>
          ))}
        </div>
        <div
          className="pw-chapter"
          id="pw-chapter-panel"
          role="tabpanel"
          aria-labelledby={`pw-tab-${active}`}
          tabIndex="0"
        >
          <div className="pw-chapter-copy" key={`copy-${active}`}>
            <span className="pw-kicker">
              A MOMENT TO {["CONNECT", "EXPRESS", "UNDERSTAND"][active]}
            </span>
            <h3>
              {chapters[active].title.split("\n").map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h3>
            <p>{chapters[active].text}</p>
            <span className="pw-chapter-index">
              0{active + 1}
              <span> / 03</span>
            </span>
          </div>
          <div className={`pw-stage pw-stage-${active}`}>
            <span className="pw-stage-word" aria-hidden="true" key={active}>
              {chapters[active].word}
            </span>
            {active === 0 && (
              <div className="pw-table-card">
                <span className="pw-mini-logo">
                  <BrandMark />
                  praisly
                </span>
                <h4>
                  Made your day?
                  <br />
                  Make ours.
                </h4>
                <DecorativeQR />
                <span>A little feedback goes a long way.</span>
                <div className="pw-table-base" />
              </div>
            )}
            {active === 1 && (
              <div className="pw-phone">
                <div className="pw-phone-speaker" />
                <span className="pw-phone-brand">BLOOM COFFEE</span>
                <span className="pw-phone-avatar">b.</span>
                <h4>
                  A good visit.
                  <br />A few good words.
                </h4>
                <Stars />
                <div className="pw-draft">
                  “Such a lovely little spot. Great coffee, a warm welcome, and
                  a reason to come back.”
                  <span>
                    YOUR WORDS, WITH A LITTLE HELP{" "}
                    <span aria-hidden="true">↗</span>
                  </span>
                </div>
                <div className="pw-phone-action">
                  Make it yours <Arrow />
                </div>
              </div>
            )}
            {active === 2 && (
              <div className="pw-mini-dashboard">
                <div className="pw-mini-dash-top">
                  <span>
                    Bloom Coffee <span className="pw-status-dot" />
                  </span>
                  <span>Overview ↗</span>
                </div>
                <div className="pw-mini-dash-stats">
                  <div>
                    <span>Google rating</span>
                    <strong>
                      4.8<small> / 5</small>
                    </strong>
                  </div>
                  <div>
                    <span>Review drafts</span>
                    <strong>128</strong>
                  </div>
                </div>
                <div className="pw-chart-caption">
                  Review activity <span>LAST 7 DAYS</span>
                </div>
                <div className="pw-bars">
                  {[30, 50, 38, 70, 55, 85, 100].map((height, i) => (
                    <div key={i}>
                      <span
                        style={{
                          "--bar": `${height}%`,
                          "--delay": `${i * 70}ms`,
                        }}
                      />
                      <small>{["M", "T", "W", "T", "F", "S", "S"][i]}</small>
                    </div>
                  ))}
                </div>
                <div className="pw-dash-note">
                  <span>♡</span> The little details, together.
                </div>
              </div>
            )}
            <span className="pw-sample">
              PRODUCT ILLUSTRATION · SAMPLE DATA
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function CampaignShowcase() {
  return (
    <section className="pw-campaigns pw-wrap" id="campaigns" aria-labelledby="pw-campaigns-title">
      <div className="pw-campaign-panel" data-reveal>
        <div className="pw-campaign-copy">
          <span className="pw-kicker pw-campaign-status">CUSTOMER MARKETING · COMING SOON</span>
          <h2 id="pw-campaigns-title">Turn a good visit into <em>the next one.</em></h2>
          <p>Your best customers already know you. Build your own opt-in customer list from the Praisly QR code, give people a reason to return, and see which offers they actually redeem.</p>
          <ul className="pw-campaign-benefits">
            <li><strong>Build your customer list</strong><span>Customers scan your QR code, enter their first name, optionally share their birthday (day and month), and confirm their WhatsApp number and consent.</span></li>
            <li><strong>Make birthdays memorable</strong><span>Prepare a personalised annual birthday offer to encourage another visit.</span></li>
            <li><strong>Give regulars a choice</strong><span>Let customers trade stamps for a small perk or save for a bigger reward on their digital loyalty card. Offer double stamps when they come back sooner.</span></li>
            <li><strong>Win back customers who have stopped visiting</strong><span>Use verified visits to plan win-back, first-visit follow-up and VIP offers for opted-in customers.</span></li>
            <li><strong>Measure actual redemptions</strong><span>Record a receipt and redeem a unique coupon at checkout to track redemptions and coupon-linked bills without counting the same receipt twice.</span></li>
          </ul>
          <p className="pw-campaign-note">Customers choose to join, independently of leaving a review, and can unsubscribe anytime. Manual sending is planned for the initial rollout. Automatic sending requires a connected WhatsApp Business Platform account and approved templates. Messaging charges may apply.</p>
        </div>
        <figure className="pw-campaign-art" aria-label="Example birthday offer and coupon redemption">
          <div className="pw-campaign-art-title"><span>Bloom Coffee</span><span>Birthday offer</span></div>
          <div className="pw-campaign-message">
            <div className="pw-campaign-greeting">Happy birthday, Aanya!</div>
            <p>A little treat from us. Enjoy a free brownie with any large coffee this week.</p>
            <div className="pw-campaign-coupon">
              <span>YOUR UNIQUE CODE</span>
              <strong>A7B2C9D4E6F1</strong>
              <span>Valid for 7 days · Single use</span>
            </div>
            <small>Reply STOP or use the unsubscribe link to stop offers.</small>
          </div>
          <div className="pw-campaign-redeem">
            <span className="pw-campaign-check" aria-hidden="true">✓</span>
            <div><strong>Coupon redeemed</strong><span>Bill recorded at checkout</span></div>
            <strong>₹450</strong>
          </div>
          <figcaption>Illustrative message and redemption · Sample data</figcaption>
        </figure>
      </div>
    </section>
  );
}

function AdvisorShowcase() {
  return (
    <section className="pw-advisor pw-wrap" id="advisor" aria-labelledby="pw-advisor-title">
      <div className="pw-advisor-panel" data-reveal>
        <div className="pw-advisor-copy">
          <span className="pw-kicker pw-campaign-status">AI BUSINESS ADVISOR · COMING SOON</span>
          <h2 id="pw-advisor-title">Know what to <em>improve next.</em></h2>
          <p>Turn your customer feedback into a clear weekly business report. Understand what people love, where experiences fall short, and which changes are worth testing.</p>
          <ul className="pw-campaign-benefits">
            <li><strong>See your weekly progress</strong><span>Compare feedback volume, ratings and positive feedback with the previous seven days.</span></li>
            <li><strong>Find recurring themes</strong><span>Spot mentions of service, waiting time, cleanliness, value and quality.</span></li>
            <li><strong>Get an actionable AI plan</strong><span>Receive practical suggestions linked to your actual feedback metrics, with a way to measure progress.</span></li>
          </ul>
          <p className="pw-campaign-note">The advisor uses aggregate feedback metrics. Customer contact details and raw comments stay out of its AI input. Recommendations help inform your decisions.</p>
        </div>
        <figure className="pw-advisor-art" aria-label="Illustrative weekly business advisor report">
          <div className="pw-advisor-art-header"><span>Weekly overview</span><small>Last 7 days</small></div>
          <div className="pw-advisor-metrics">
            <div><span>Feedback responses</span><strong>27</strong><small>+7 vs previous week</small></div>
            <div><span>Average rating</span><strong>4.2 <span>★</span></strong><small>+0.2 vs previous week</small></div>
          </div>
          <div className="pw-advisor-theme">
            <strong>Wait time &amp; speed</strong>
            <div className="pw-advisor-legend"><span>4–5 stars</span><span>1–3 stars</span></div>
            <div className="pw-advisor-bar"><span style={{width:"80%"}}></span><b>8</b></div>
            <div className="pw-advisor-bar pw-advisor-bar-low"><span style={{width:"50%"}}></span><b>5</b></div>
          </div>
          <div className="pw-advisor-action"><span>THIS WEEK'S ACTION</span><strong>Time orders during your busiest hour and test one improvement.</strong><p>5 lower-rated responses mentioned wait time and speed.</p><small>Check progress by comparing the feedback mentions next week.</small></div>
          <figcaption>Illustrative business advisor report · Sample data</figcaption>
        </figure>
      </div>
    </section>
  );
}

const questions = marketing.questions;

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [yearly, setYearly] = useState(false);
  const [motion, setMotion] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const root = useRef(null);
  const menuToggle = useRef(null);
  const [activeSection, setActiveSection] = useState("");

  // Keep pointer motion local to the illustration; no React renders per frame.
  useEffect(() => {
    const artwork = root.current.querySelector(".pw-hero-art");
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let x = 0;
    let y = 0;
    let targetX = 0;
    let targetY = 0;
    const animate = () => {
      x += (targetX - x) * 0.12;
      y += (targetY - y) * 0.12;
      artwork.style.setProperty("--pointer-x", x.toFixed(4));
      artwork.style.setProperty("--pointer-y", y.toFixed(4));
      frame =
        Math.abs(targetX - x) + Math.abs(targetY - y) > 0.002
          ? requestAnimationFrame(animate)
          : 0;
    };
    const move = (event) => {
      if (
        !motion ||
        !pointer.matches ||
        reduced.matches ||
        event.pointerType === "touch"
      )
        return;
      const rect = artwork.getBoundingClientRect();
      targetX = Math.max(
        -1,
        Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1),
      );
      targetY = Math.max(
        -1,
        Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1),
      );
      if (!frame) frame = requestAnimationFrame(animate);
    };
    const reset = () => {
      targetX = targetY = 0;
      if (!frame) frame = requestAnimationFrame(animate);
    };
    artwork.addEventListener("pointermove", move, { passive: true });
    artwork.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    return () => {
      cancelAnimationFrame(frame);
      artwork.removeEventListener("pointermove", move);
      artwork.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
      artwork.style.removeProperty("--pointer-x");
      artwork.style.removeProperty("--pointer-y");
    };
  }, [motion]);

  useEffect(() => {
    const page = root.current;
    const sections = [...page.querySelectorAll("section[id]")];
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = document.documentElement.scrollHeight - innerHeight;
      page.style.setProperty(
        "--page-progress",
        height > 0 ? Math.min(1, scrollY / height) : 0,
      );
      const current = sections
        .filter(
          (section) =>
            section.getBoundingClientRect().top <= innerHeight * 0.35,
        )
        .at(-1);
      setActiveSection(current?.id ?? "");
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    queue();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);
  useEffect(() => {
    const previousTitle = document.title;
    document.title = marketing.title;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = (e) => setMotion(!e.matches);
    media.addEventListener("change", updateMotion);
    const elements = root.current.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("pw-visible");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.08 },
    );
    elements.forEach((el) => observer.observe(el));
    return () => {
      document.title = previousTitle;
      observer.disconnect();
      media.removeEventListener("change", updateMotion);
    };
  }, []);
  const support = import.meta.env.VITE_SUPPORT_PHONE;
  return (
    <div className={`pw-site ${motion ? "pw-motion" : "pw-still"}`} ref={root}>
      <a href="#main-content" className="pw-skip">
        Skip to content
      </a>
      <header
        className="pw-header"
        onKeyDown={(event) => {
          if (event.key === "Escape" && menuOpen) {
            setMenuOpen(false);
            menuToggle.current?.focus();
          }
        }}
      >
        <div className="pw-wrap pw-nav">
          <Brand className="pw-logo" />
          <nav className="pw-desktop-nav" aria-label="Main navigation">
            <a
              href="#campaigns"
              aria-current={
                activeSection === "campaigns" ? "location" : undefined
              }
            >
              Customer marketing
            </a>
            <a
              href="#experience"
              aria-current={
                activeSection === "experience" ? "location" : undefined
              }
            >
              Reviews
            </a>
            <a href="#advisor" aria-current={activeSection === "advisor" ? "location" : undefined}>
              AI Advisor
            </a>
            <a
              href="#pricing"
              aria-current={
                activeSection === "pricing" ? "location" : undefined
              }
            >
              Pricing
            </a>
          </nav>
          <div className="pw-nav-actions">
            <Link to="/login" className="pw-login">
              Log in <Arrow diagonal />
            </Link>
            <Link to="/signup" className="pw-button pw-button-small">
              Get started{" "}
              <span>
                <Arrow diagonal />
              </span>
            </Link>
            <button
              className="pw-menu-toggle"
              ref={menuToggle}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="pw-mobile-nav"
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? "−" : "+"}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav
            id="pw-mobile-nav"
            className="pw-mobile-nav"
            aria-label="Mobile navigation"
          >
            {[
              ["Customer marketing", "#campaigns"],
              ["Reviews", "#experience"],
              ["AI Advisor", "#advisor"],
              ["Pricing", "#pricing"],
              ["Questions", "#questions"],
            ].map(([label, href]) => (
              <a key={href} href={href} onClick={() => setMenuOpen(false)}>
                {label}
                <Arrow diagonal />
              </a>
            ))}
            <Link to="/login">
              Log in <Arrow diagonal />
            </Link>
          </nav>
        )}
      </header>

      <main id="main-content">
        <section className="pw-hero pw-wrap" aria-labelledby="pw-hero-title">
          <div className="pw-hero-top">
            <span className="pw-kicker">
              <span className="pw-status-dot" /> CUSTOMER RETENTION FOR LOCAL BUSINESSES
            </span>
            <button
              className="pw-motion-toggle"
              onClick={() => setMotion((v) => !v)}
              aria-pressed={motion}
            >
              {motion ? "Pause" : "Play"} motion{" "}
              <span aria-hidden="true">{motion ? "Ⅱ" : "▷"}</span>
            </button>
          </div>
          <div className="pw-hero-layout">
            <div className="pw-hero-copy">
              <h1 id="pw-hero-title">
                <span className="pw-title-line">
                  <span>Give customers</span>
                </span>
                <span className="pw-title-line">
                  <span>
                    <em>a reason to</em>
                  </span>
                </span>
                <span className="pw-title-line">
                  <span>
                    <em>come back.</em>
                    <span className="pw-title-dot" aria-hidden="true">
                      ✳
                    </span>
                  </span>
                </span>
              </h1>
              <p>
                Turn first-time visitors into regulars. Our upcoming marketing tools let you build an opt-in customer list, prepare personalised WhatsApp and birthday offers, and track coupon redemptions. Collect honest Google reviews with the same QR code.
              </p>
              <div className="pw-hero-product-links">
                <a href="#campaigns" className="pw-hero-campaign-link">Explore customer marketing — coming soon <Arrow diagonal /></a>
              </div>
              <div className="pw-hero-actions">
                <Link to="/signup" className="pw-button">
                  Start your 7-day free trial{" "}
                  <span>
                    <Arrow diagonal />
                  </span>
                </Link>
                <a href="#demo" className="pw-text-link">
                  Try the review demo <span>↓</span>
                </a>
              </div>
              <span className="pw-hero-footnote">
                7 DAYS FREE · NO CARD NEEDED · THEN ₹499 / MONTH
              </span>
            </div>
            <HeroScene qr={<DecorativeQR />} />
          </div>
          <div className="pw-hero-bottom">
            <span>LESS FRICTION. MORE FEELING.</span>
            <span>
              SCROLL TO FIND YOUR SPARK <span>↓</span>
            </span>
          </div>
        </section>

        <div
          className="pw-ribbon"
          aria-label="For cafés, salons, clinics, studios, and neighbourhood favourites"
        >
          <div className="pw-ribbon-track">
            {[0, 1].map((copy) => (
              <div key={copy} aria-hidden={copy === 1}>
                {[
                  "Cafés",
                  "Salons",
                  "Clinics",
                  "Studios",
                  "Neighbourhood favourites",
                ].map((item) => (
                  <span key={item}>
                    {item}
                    <Spark />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <CampaignShowcase />

        <section className="pw-intro pw-wrap" data-reveal>
          <h2>One QR code.<br /><em>Three ways to grow.</em></h2>
          <div className="pw-value-grid pw-growth-pillars">
            <div><span className="pw-kicker">CUSTOMER MARKETING · COMING SOON</span><h3>Bring customers back</h3><p>Build an opt-in customer list, prepare personalised WhatsApp and birthday offers, and track coupon redemptions.</p><a className="pw-text-link" href="#campaigns">Explore customer marketing <Arrow diagonal /></a></div>
            <div><span className="pw-kicker">REPUTATION</span><h3>Get discovered</h3><p>Make honest Google reviews easy with QR codes, optional AI drafts and private feedback.</p><a className="pw-text-link" href="#experience">Explore reviews <Arrow diagonal /></a></div>
            <div><span className="pw-kicker">AI BUSINESS ADVISOR · COMING SOON</span><h3>Know what to improve</h3><p>Turn weekly feedback trends into clear recommendations and practical next steps.</p><a className="pw-text-link" href="#advisor">Explore AI Advisor <Arrow diagonal /></a></div>
          </div>
        </section>

        <Showcase />
        <CustomerFlowDemo />

        <AdvisorShowcase />

        <section className="pw-features pw-wrap" id="features">
          <div className="pw-section-top">
            <span className="pw-kicker">
              02 / TOOLS FOR YOUR DAILY WORK
            </span>
            <span className="pw-tiny">ASK. LISTEN. UNDERSTAND.</span>
          </div>
          <div className="pw-feature-heading" data-reveal>
            <h2>
              Make feedback
              <br />
              <em>part of your day.</em>
            </h2>
            <p>
              Put your invitation where customers will see it.
              <br />
              Give their feedback somewhere to go.
            </p>
          </div>
          <div className="pw-feature-grid">
            <article className="pw-feature-card pw-feature-qr" data-reveal>
              <div className="pw-card-label">
                <span>01 / YOUR BRAND, FRONT & CENTRE</span>
                <Arrow diagonal />
              </div>
              <div className="pw-qr-stack" aria-hidden="true">
                <div className="pw-qr-back">
                  say
                  <br />
                  something
                  <br />
                  <em>lovely.</em>
                  <Spark />
                </div>
                <div className="pw-qr-front">
                  <span>
                    GOOD COFFEE?
                    <br />
                    GOOD WORDS.
                  </span>
                  <DecorativeQR />
                  <span>BLOOM COFFEE</span>
                </div>
              </div>
              <div className="pw-feature-text">
                <h3>
                  Download. Print.
                  <br />
                  Start the conversation.
                </h3>
                <p>Your business QR code, ready to download and print. Physical stands and printing are not included.</p>
              </div>
            </article>
            <article
              className="pw-feature-card pw-feature-feedback"
              data-reveal
            >
              <div className="pw-card-label">
                <span>02 / A LITTLE CLOSER</span>
                <Arrow diagonal />
              </div>
              <div className="pw-note-art" aria-hidden="true">
                <span className="pw-note-pin" />
                <span className="pw-note-heart">♡</span>
                <p>
                  It's the little things.
                  <br />
                  Thanks for listening.
                </p>
                <span>A NOTE, JUST FOR YOU.</span>
              </div>
              <div className="pw-feature-text">
                <h3>
                  Read the feedback.
                  <br />
                  Choose your next step.
                </h3>
                <p>
                  Read private customer feedback in your dashboard and use the details to decide what needs attention.
                </p>
              </div>
            </article>
            <article className="pw-feature-card pw-feature-wide" data-reveal>
              <div className="pw-feature-wide-copy">
                <div className="pw-card-label">
                  <span>03 / A FRESH PERSPECTIVE</span>
                  <Arrow diagonal />
                </div>
                <h3>
                  Know where
                  <br />
                  <em>you stand.</em>
                </h3>
                <p>
                  Compare your Google rating and review count with up to 3 competitors per location. These comparisons are not Google Maps search rankings.
                </p>
                <span className="pw-tiny">
                  MORE CONTEXT. A CLEARER PICTURE.
                </span>
              </div>
              <div
                className="pw-neighbourhood"
                aria-label="Illustration of local business review comparisons"
              >
                <div className="pw-map-grid" />
                <div className="pw-map-road" />
                <div className="pw-map-dot pw-map-dot-a" />
                <div className="pw-map-dot pw-map-dot-b" />
                <div className="pw-map-pin">
                  <Spark />
                  <span>You are here.</span>
                </div>
                <div className="pw-map-card">
                  <span>
                    <span className="pw-map-icon">b.</span>Bloom Coffee{" "}
                    <span>↗</span>
                  </span>
                  <div>
                    <strong>
                      4.8 <span>★</span>
                    </strong>
                    <small>246 reviews</small>
                  </div>
                </div>
                <span className="pw-map-label">
                  A LITTLE LOOK AROUND · SAMPLE DATA
                </span>
              </div>
            </article>
          </div>
        </section>

        <ProductTour />

        <section className="pw-pricing" id="pricing">
          <div className="pw-wrap pw-pricing-layout">
            <div className="pw-pricing-copy" data-reveal>
              <span className="pw-kicker">04 / KEEP IT SIMPLE</span>
              <h2>
                One location.
                <br />
                <em>One clear price.</em>
              </h2>
              <p>
                Try Praisly with your first location for 7 days.{' '}
                <br />
                Choose a paid plan when you are ready.
              </p>
              <div className="pw-price-doodle" aria-hidden="true">
                <Spark />
                <span>
                  small investment.
                  <br />a lot to love.
                </span>
                <svg viewBox="0 0 180 100">
                  <path d="M8 10C80 90 114 1 134 30s-37 48-3 39l32-12m-24-10 27 8-15 27" />
                </svg>
              </div>
            </div>
            <div className="pw-price-card" data-reveal>
              <div className="pw-price-top">
                <span>THE WHOLE PACKAGE</span>
                <Spark />
              </div>
              <div
                className="pw-billing-toggle"
                role="group"
                aria-label="Billing frequency"
              >
                <button aria-pressed={!yearly} onClick={() => setYearly(false)}>
                  Monthly
                </button>
                <button aria-pressed={yearly} onClick={() => setYearly(true)}>
                  Yearly <span>2 months free</span>
                </button>
              </div>
              <div className="pw-price" aria-live="polite">
                <span>₹</span>
                <strong>{yearly ? Math.round(marketing.yearly / 12) : marketing.monthly}</strong>
                <span>/ month</span>
              </div>
              <p className="pw-price-note">
                {yearly
                  ? "₹4,990 billed yearly · rounded monthly equivalent"
                  : "Billed monthly. Cancel renewal anytime."}
              </p>
              <div className="pw-price-line" />
              <ul>
                {[
                  "1 business location included",
                  "Custom QR codes & review requests",
                  "AI-assisted review drafts",
                  "Private customer feedback",
                  "Track up to 3 competitors per location",
                  "Review activity & analytics",
                ].map((feature) => (
                  <li key={feature}>
                    <span>↗</span>
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="pw-plan-scope">
                <p><strong>More than one location?</strong> Each extra location is ₹{marketing.extraLocation}/month, billed as a separate add-on. An active main plan is required.</p>
                <p>The trial covers your first location and ends without an automatic charge. Download and print your QR code yourself; no physical stand is included. Review submissions and draft retries are subject to anti-spam limits.</p>
              </div>
              <Link to="/signup" className="pw-button">
                Start your 7-day free trial{" "}
                <span>
                  <Arrow diagonal />
                </span>
              </Link>
              <span className="pw-price-foot">NO CREDIT CARD NEEDED</span>
            </div>
          </div>
        </section>

        <section className="pw-faq pw-wrap" id="questions">
          <div data-reveal>
            <span className="pw-kicker">05 / A FEW GOOD QUESTIONS</span>
            <h2>
              Glad
              <br />
              <em>you asked.</em>
            </h2>
            <span className="pw-faq-asterisk" aria-hidden="true">
              ✳
            </span>
          </div>
          <div className="pw-faq-list" data-reveal>
            {questions.map(([q, a], i) => (
              <details key={q}>
                <summary>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <h3>{q}</h3>
                  <span className="pw-faq-plus" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <footer className="pw-footer">
          <div className="pw-wrap">
            <div className="pw-footer-top">
              <span className="pw-kicker">
                HERE'S TO YOUR NEXT GOOD VISIT.
              </span>
              <a href="#main-content" className="pw-back-top">
                Back to top ↑
              </a>
            </div>
            <div className="pw-footer-cta">
              <h2>
                Make the next visit
                <br />
                <em>matter.</em>
              </h2>
              <Link
                to="/signup"
                className="pw-footer-circle"
                aria-label="Get started with Praisly"
              >
                <Arrow diagonal />
              </Link>
            </div>
            <div className="pw-footer-wordmark" aria-hidden="true">
              <BrandMark />
              praisly
            </div>
            <div className="pw-footer-bottom">
              <span>© 2026 PRAISLY · MADE FOR THE LOCAL GOOD.</span>
              <nav aria-label="Footer navigation">
                <a href="#campaigns">Customer marketing</a>
                <a href="#advisor">AI Advisor</a>
                <Link to="/privacy">Privacy</Link>
                <Link to="/terms">Terms</Link>
                {support && (
                  <a
                    href={`https://wa.me/${support}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Say hello <Arrow diagonal />
                  </a>
                )}
                <Link to="/login">Log in</Link>
              </nav>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
