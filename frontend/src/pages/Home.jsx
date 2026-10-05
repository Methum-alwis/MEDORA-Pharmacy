import { Link } from 'react-router-dom'

function CrossMark() {
  return <span className="home-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 3v18M3 12h18" /></svg></span>
}

function Home() {
  return (
    <main className="home-page">
      <nav className="home-nav" aria-label="Primary navigation">
        <Link className="home-brand" to="/"><CrossMark /><span><strong>Northstar</strong><small>Pharmacy care, connected</small></span></Link>
        <div className="home-nav-links"><a href="#services">Services</a><a href="#why-us">Why Northstar</a><a href="#prescriptions">Prescriptions</a></div>
        <div className="home-auth-links"><a className="home-signin" href="/login">Login</a><a className="home-signup" href="/register">Register <span aria-hidden="true">↗</span></a></div>
      </nav>

      <section className="home-hero" id="approach">
        <div className="home-hero-copy">
          <p className="home-kicker"><span /> Trusted pharmacy operations</p>
          <h1>Your health,<br /><em>our priority.</em></h1>
          <p className="home-intro">A calmer way to manage medicines, prescriptions, orders, and everyday pharmacy care.</p>
          <div className="home-hero-actions"><a className="home-primary-action" href="/shop">Shop medicines <span aria-hidden="true">→</span></a><a className="home-secondary-action" href="#services">Explore services</a></div>
          <p className="home-note"><span className="home-status-dot" /> Secure access for every shift</p>
        </div>
        <div className="home-hero-visual"><img src="/images/home-pharmacy-hero.svg" alt="Illustration of a welcoming pharmacy storefront" /><div className="home-float-note"><span>✦</span><div><strong>Care, tracked precisely.</strong><small>Every handoff in one view.</small></div></div></div>
      </section>

      <section className="home-services" id="services">
        <div className="home-section-heading"><p className="home-kicker"><span /> One connected workspace</p><h2>Everything your team needs<br /><em>to care well.</em></h2></div>
        <div className="home-service-grid">
          <article><span className="service-icon">✚</span><span className="capability-index">01</span><h3>Prescription care</h3><p>Upload and review prescriptions with a clear, traceable workflow.</p><Link to="/prescriptions">Open prescriptions <span>→</span></Link></article>
          <article><span className="service-icon">▦</span><span className="capability-index">02</span><h3>Medicine catalog</h3><p>Browse the current medicine catalog and check availability before visiting.</p><a href="/shop">Browse medicines <span>→</span></a></article>
          <article><span className="service-icon">⌁</span><span className="capability-index">03</span><h3>Order fulfillment</h3><p>Follow your prescription and order status through a secure account.</p><a href="/login">Open my account <span>→</span></a></article>
        </div>
      </section>

      <section className="home-care-band" id="why-us"><div><p className="home-kicker"><span /> Designed around care</p><h2>Less noise.<br /><em>More time for people.</em></h2><p>Northstar brings the operational details together so your team can focus on accurate, thoughtful service.</p></div><img src="/images/home-delivery-care.svg" alt="Illustration of a healthcare parcel and heart monitor" /></section>

      <section className="home-prescription-cta" id="prescriptions"><div><p className="home-kicker"><span /> Prescription service</p><h2>Keep the next step simple.</h2><p>Sign in to upload a prescription and follow its review status through the pharmacy workflow.</p></div><a className="home-primary-action" href="/login">Upload prescription <span aria-hidden="true">→</span></a></section>

      <footer className="home-footer"><span><strong>Northstar Pharmacy</strong></span><span>Professional care, clearly managed</span><span>Customer care · Staff workspace</span><a href="/login">Staff login</a></footer>
      <footer className="home-footer"><span><strong>Northstar Pharmacy</strong></span><span>Professional care, clearly managed</span><span>Customer care · Staff workspace</span><a href="/staff/login">Staff login</a></footer>
    </main>
  )
}

export default Home
