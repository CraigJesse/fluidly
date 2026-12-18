import { useState } from 'react'
import useEmblaCarousel from 'embla-carousel-react'
import { MapPin, Search, Star, User } from 'lucide-react'
import Button from '../components/Button'
import Reveal from '../components/Reveal'
import { BankSearch, Board, NewsList } from '../components'
import heroImg from '../assets/image/hero-img.png'
/* ==== HOMEPAGE ==== */

/* CSS DESIGNS */
const css = `
  .home { padding-bottom: clamp(56px, 9vw, 112px); }
  .section { margin-top: clamp(56px, 9vw, 112px); }

/* ---------- 1. Hero ---------- */
  .hero {
    position: relative;
    display: grid;
    place-items: center;
    min-height: clamp(320px, calc(100vh - 260px), 520px);
    padding: clamp(24px, 3vw, 48px) var(--space-md);
    border-radius: clamp(20px, 2.4vw, 36px);
    overflow: hidden;
    text-align: center;
    color: var(--color-white);
    background: var(--color-primary);
  }

  /* The photo (gradient already baked in) fills the banner behind the text */
  .hero-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* Text and buttons sit above the photo */
  .hero-content {
    position: relative;
    z-index: 1;
    max-width: 1200px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: clamp(10px, 1.4vw, 20px);
  }

  /* Sized so the headline fits on one line on desktop, as in Figma */
  .hero-title {
    font-size: clamp(1.7rem, 4.4vw, 5rem);
    text-wrap: balance;
  }

  .hero-text {
    font-family: var(--font-sub);
    font-style: italic;
    font-size: clamp(0.85rem, 1.4vw, 1.3rem);
    line-height: 1.45;
    max-width: 1080px;
  }

  .hero-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-sm);
    margin-top: var(--space-xs);
  }

  /* ---------- 2. How we bridge the gap ---------- */
  .how-title {
    text-align: center; color: var(--color-navy);
    font-size: clamp(1.8rem, 4.4vw, 4rem);
    line-height: 1.3;
    margin-bottom: var(--space-lg);
  }
  .how-grid {
    display: grid; grid-template-columns: 1fr 1fr;
    gap: clamp(32px, 8vw, 105px);
    align-items: start;
  }
  .how-heading {
    text-align: center; font-family: var(--font-sub); font-weight: 700;
    font-size: clamp(1.6rem, 3vw, 2.8rem);
    margin-bottom: var(--space-md);
  }
  .how-heading.red { color: var(--color-primary); }
  .how-heading.navy { color: var(--color-navy); }
  .steps {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    grid-auto-rows: 1fr;
    gap: clamp(14px, 1.8vw, 28px);
  }
  .step {
    padding: clamp(14px, 1.5vw, 22px);
    min-height: 12.4vw;
    border-radius: 14px; color: var(--color-white);
    transition: transform var(--transition), box-shadow var(--transition), background var(--transition);
  }
  .step-red { background: var(--color-primary); }
  .step-navy { background: var(--color-navy); }
  /* Hover: lifts, grows slightly and darkens */
  .step:hover { transform: translateY(-6px) scale(1.02); box-shadow: var(--shadow-md); }
  .step-red:hover { background: var(--color-primary-dark); }
  .step-navy:hover { background: var(--color-navy-dark); }
  .step h4 { font-size: clamp(0.95rem, 1.2vw, 1.15rem); line-height: 1.2; margin-bottom: 8px; }
  .step p { font-size: clamp(0.65rem, 0.8vw, 0.75rem); line-height: 1.45; }

  /* ---------- 3. Bloodbanks ---------- */
  .bb-title {
    text-align: center; color: var(--color-primary);
    font-size: clamp(2rem, 5.5vw, 5rem); text-transform: uppercase;
  }
  .bb-sub {
    text-align: center; font-family: var(--font-sub); font-style: italic;
    font-size: clamp(1.1rem, 2.8vw, 2.6rem); margin-top: var(--space-xs);
  }
  .bb-form, .bb-nearest {
    display: flex; align-items: center; gap: 12px;
    max-width: 740px; margin: var(--space-sm) auto 0;
  }
  .bb-pin { color: var(--color-primary); flex-shrink: 0; }
  .bb-bar {
    flex: 1; display: flex; align-items: center; gap: 12px;
    background: var(--color-gray); border-radius: var(--radius-pill);
    padding: 0 20px; font-style: italic; min-height: 52px;
  }
  .bb-input { flex: 1; background: none; border: none; outline: none; font: inherit; padding: 12px 0; min-width: 0; }
  .bb-submit { background: none; color: var(--color-primary); display: grid; place-items: center; }
  .bb-map {
    position: relative; z-index: 0; margin-top: var(--space-md);
    height: clamp(240px, 33vw, 480px); border-radius: clamp(20px, 2.4vw, 36px);
    overflow: hidden; background: #d9d9d9;
  }
  .bb-map iframe { display: block; width: 100%; height: 100%; border: 0; }

  /* ---------- 4. About ---------- */
  #about { scroll-margin-top: 96px; }
  .about-title {
    text-align: center; color: var(--color-primary);
    font-size: clamp(2.2rem, 7vw, 6.5rem); line-height: 1.3;
    max-width: 10.2em; margin-inline: auto;
    margin-bottom: var(--space-md);
  }
  .about-box {
    background: var(--color-primary); color: var(--color-white);
    text-align: center; border-radius: 28px;
    padding: clamp(24px, 4vw, 40px) clamp(20px, 5vw, 64px);
    max-width: 1000px; margin-inline: auto;
    font-family: var(--font-sub); font-size: clamp(1rem, 1.8vw, 1.3rem);
  }

   /* ---------- 5. Reviews ---------- */
  .rev-intro { width: min(1050px, 100% - 2 * var(--space-md)); margin-inline: auto; }
  .rev-title { color: var(--color-navy); font-size: clamp(2.2rem, 7vw, 6.5rem); line-height: 1.3; max-width: 9em; }
  .rev-sub { font-size: clamp(1rem, 2.1vw, 2rem); max-width: 780px; margin-top: var(--space-sm); }

  /* Viewport: clips the cards. Vertical padding gives the hover lift room. */
  .embla { overflow: hidden; padding-block: 12px; margin-top: var(--space-md); cursor: grab; }
  .embla:active { cursor: grabbing; }

  /* Track: negative margin cancels the first slide's left padding */
  .embla-track { display: flex; touch-action: pan-y pinch-zoom; }

  /* Slide: fixed width, padding-left creates the 20px gap between cards */
  .embla-slide { flex: 0 0 clamp(280px, 23.5vw, 420px); min-width: 0; padding-left: 24px; }

  .review {
    height: 100%;
    background: var(--color-navy); color: var(--color-white);
    border-radius: 14px; padding: 24px 28px; user-select: none;
    transition: transform var(--transition), box-shadow var(--transition), background var(--transition);
  }
  .review:hover { transform: translateY(-6px); box-shadow: var(--shadow-md); background: var(--color-navy-dark); }
  .review-head { display: flex; align-items: center; gap: 8px; font-family: var(--font-sub); font-weight: 700; font-size: 1.5rem; }
  .review-stars { display: flex; gap: clamp(8px, 1.2vw, 18px); margin: 6px 0 10px; }
  .review p { font-size: clamp(0.85rem, 1vw, 1rem); line-height: 1.5; }

  /* ---------- Mobile ---------- */
  @media (max-width: 900px) {
    .how-grid { grid-template-columns: 1fr; gap: var(--space-lg); }
    .step { min-height: 0; }
    .step p { font-size: 0.8rem; }
  }
  @media (max-width: 480px) {
    .hero { border-radius: 20px; }
    .steps { grid-template-columns: 1fr; }
    .about-box { border-radius: 20px; }
  }
`

// ----- Content -----
const donorSteps = [
  {
    title: 'Create Your Profile & Log In',
    text: 'Sign up with your basic details, blood type, and medical history, or log in with credentials provided by a partner blood bank and select Donor as your account type.',
  },
  {
    title: 'Explore Drives & Check Compatibility',
    text: 'Browse nearby blood banks, upcoming donation drives, and compatible blood types right from your personalized dashboard.',
  },
  {
    title: 'Donate at a Partner Blood Bank',
    text: 'Visit your chosen blood bank location to donate. The blood bank admin logs your donation directly into your profile.',
  },
  {
    title: 'Track History & Earn Credits',
    text: 'View your past and upcoming donation schedule and collect donor credits that unlock tiers and future benefits.',
  },
]

const requesterSteps = [
  {
    title: 'Register & Select Patient Role',
    text: 'Create an account with your personal details, blood type, and medical history, then log in as a Patient to access your request dashboard.',
  },
  {
    title: 'Search Compatible Blood Availability',
    text: 'Filter participating blood banks to instantly view available stocks matching your compatible blood types.',
  },
  {
    title: 'Submit a Blood Request',
    text: 'Fill out the online request form and complete processing as an individual, through an accredited organization, or using earned credits.',
  },
  {
    title: 'Track Your Request in Real Time',
    text: 'Monitor your order status from blood bank review to approval and release directly from your dashboard.',
  },
]

const reviews = [
  {
    name: 'Alvin S.',
    rating: 4,
    text: '"Using Fluidly made donating blood so much easier to keep track of. I can check upcoming blood drives, see my past donation dates, and watch my donor credits build up every time I give."',
  },
  {
    name: 'Clarissa D',
    rating: 5,
    text: '"When my dad needed blood urgently, we didn\'t have to panic and post all over social media anymore. We checked compatible blood availability right on Fluidly, sent a request, and tracked the approval status until it was ready."',
  },
  {
    name: 'Mark V.',
    rating: 4,
    text: '"Signing up took just a couple of minutes, and seeing which blood types I\'m compatible with helped me understand how my donation actually helps. Once I donated at the blood bank, my record showed up right on my dashboard."',
  },
  {
    name: 'Patricia L.',
    rating: 5,
    text: '"The real-time request tracker gave our family so much peace of mind while waiting. Instead of guessing if our request went through, we could see every update from blood bank review to release right on the site."',
  },
]

function Home() {
  const [query, setQuery] = useState('')
  const [searched, setSearched] = useState(false)
  const [mapBounds, setMapBounds] = useState('120.86,14.48,121.10,14.72')
  const [mapMarker, setMapMarker] = useState('')
  const [typeId, setTypeId] = useState(null)
  const [compatible, setCompatible] = useState(true)

  // Draggable carousel (Embla handles mouse and touch dragging)
  const [emblaRef] = useEmblaCarousel({ loop: true, align: 'start', dragFree: true })
  const loopedReviews = [...reviews, ...reviews, ...reviews]

  async function handleSearch(e) {
    e.preventDefault()
    const location = query.trim()
    if (!location) {
      setSearched(false)
      setMapBounds('120.86,14.48,121.10,14.72')
      setMapMarker('')
      return
    }
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ph&q=${encodeURIComponent(location)}`,
      )
      const [place] = await response.json()
      if (!place) {
        setSearched(false)
        return
      }
      const lat = Number(place.lat)
      const lon = Number(place.lon)
      setMapBounds(`${lon - 0.08},${lat - 0.06},${lon + 0.08},${lat + 0.06}`)
      setMapMarker(`&marker=${lat},${lon}`)
      setSearched(true)
    } catch {
      setSearched(false)
    }
  }

  // "Get to know us" button scrolls to the About section
  function scrollToAbout() {
    document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="home">
      <style href="fluidly-home" precedence="default">
        {css}
      </style>

      {/* 1. HERO */}
      <section className="container">
        <Reveal direction="down">
          <div className="hero">
            <img className="hero-bg" src={heroImg} alt="" />
            <div className="hero-content">
              <h1 className="hero-title">Connecting life, one drop at a time</h1>
              <p className="hero-text">
                Fluidly is a centralized blood donation and request platform designed to bridge the gap between willing
                donors and patients in urgent need. By streamlining donor scheduling, real-time blood type matching, and
                blood bank coordination, we remove the delays that stand between generosity and saving a life.
              </p>
              <div className="hero-actions">
                <Button to="/signin">Sign in</Button>
                <Button variant="secondary" onClick={scrollToAbout}>
                  Get to know us
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 2. HOW WE BRIDGE THE GAP */}
      <section className="container section">
        <Reveal>
          <h2 className="how-title">
            HOW WE BRIDGE THE GAP:
            <br />
            Connecting you to bloodbanks
          </h2>
          <div className="how-grid">
            <div>
              <h3 className="how-heading red">As donors</h3>
              <div className="steps">
                {donorSteps.map((s) => (
                  <div className="step step-red" key={s.title}>
                    <h4>{s.title}</h4>
                    <p>{s.text}</p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="how-heading navy">As Requesters</h3>
              <div className="steps">
                {requesterSteps.map((s) => (
                  <div className="step step-navy" key={s.title}>
                    <h4>{s.title}</h4>
                    <p>{s.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 3. BLOODBANKS: live stock, location search and partner bank results */}
      <section className="section">
        <Reveal>
          <div className="container">
            <h2 className="bb-title">Bloodbanks</h2>
            <p className="bb-sub">Search the nearest bloodbank in your area.</p>

            <form className="bb-form" onSubmit={handleSearch}>
              <MapPin className="bb-pin" size={26} />
              <div className="bb-bar">
                <input
                  className="bb-input"
                  type="text"
                  placeholder="Enter your location, e.g Quezon City, Manila"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <button className="bb-submit" type="submit" aria-label="Search">
                  <Search size={20} />
                </button>
              </div>
            </form>

            {searched && <p className="bb-sub">Showing the map near {query.trim()}.</p>}
            <div className="bb-map">
              <iframe
                title="OpenStreetMap location map"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${mapBounds}&layer=mapnik${mapMarker}`}
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
          <div className="container section">
            <h3 className="how-heading navy">Available blood by type</h3>
            <Board value={typeId} onChange={setTypeId} />
            <div style={{ marginTop: 'var(--space-md)' }}>
              <BankSearch
                q={query}
                setQ={setQuery}
                typeId={typeId}
                setTypeId={setTypeId}
                compatible={compatible}
                setCompatible={setCompatible}
                showRequest={false}
              />
            </div>
          </div>
        </Reveal>
      </section>

      {/* 4. ABOUT (target of the "Get to know us" button) */}
      <section className="container section" id="about">
        <Reveal>
          <h2 className="about-title">Who are we and What do we do?</h2>
          <div className="about-box">
            Fluidly is a centralized blood donation system designed to bridge the gap between willing donors, patients
            in need, and partner blood banks. By replacing uncertain social media appeals with fast, structured blood
            bank matching, we make searching for compatible blood and managing donations effortless. From tracking donor
            history and credits to submitting and monitoring urgent blood requests in real time, Fluidly ensures
            life-saving connections happen smoothly when every second counts.
          </div>
        </Reveal>
      </section>

      <section className="container section" id="news">
        <Reveal>
          <h2 className="rev-title">Blood information and news</h2>
          <p className="rev-sub">Updates and guidance from our blood bank partners.</p>
          <NewsList />
        </Reveal>
      </section>

      {/* 5. REVIEWS: draggable carousel */}
      <section className="container section">
        <Reveal>
          <div className="rev-intro">
            <h2 className="rev-title">What people says about us</h2>
            <p className="rev-sub">
              Hear about how fluidly connects people and lives together seamlessly and conveniently.
            </p>
          </div>
          <div className="embla" ref={emblaRef}>
            <div className="embla-track">
              {loopedReviews.map((r, i) => (
                <div className="embla-slide" key={`${r.name}-${i}`}>
                  <article className="review">
                    <div className="review-head">
                      <User size={28} fill="currentColor" /> {r.name}
                    </div>
                    <div className="review-stars" aria-label={`${r.rating} out of 5 stars`}>
                      {Array.from({ length: r.rating }).map((_, s) => (
                        <Star key={s} size={18} fill="currentColor" />
                      ))}
                    </div>
                    <p>{r.text}</p>
                  </article>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  )
}

export default Home
