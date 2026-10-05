import { Link, useLocation } from 'react-router-dom'

export default function Layout({ title, kicker, children }) {
  const location = useLocation()

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to="/dashboard">
          <div className="brand-mark">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20M2 12h20"></path>
            </svg>
          </div>
          <div className="brand-text">
            <h2>Northstar</h2>
            <small>Pharmacy OS</small>
          </div>
        </Link>

        <nav className="nav-links">
          <Link to="/dashboard" className={location.pathname === '/dashboard' ? 'active' : ''}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
            <span>Dashboard</span>
          </Link>

          <Link to="/orders" className={location.pathname === '/orders' ? 'active' : ''}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
            <span>Orders</span>
          </Link>

          <Link to="/prescriptions" className={location.pathname === '/prescriptions' ? 'active' : ''}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
            <span>Prescriptions</span>
          </Link>

          <Link to="/inventory" className={location.pathname === '/inventory' ? 'active' : ''}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path><path d="m3.3 7 8.7 5 8.7-5"></path><path d="M12 22V12"></path></svg>
            <span>Inventory</span>
          </Link>

          <Link to="/billing" className={location.pathname === '/billing' ? 'active' : ''}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"></rect><line x1="2" y1="10" x2="22" y2="10"></line></svg>
            <span>Billing</span>
          </Link>

          <Link to="/reports" className={location.pathname === '/reports' ? 'active' : ''}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
            <span>Reports</span>
          </Link>
        </nav>

        <div className="sidebar-foot">
          <span>SYSTEM READY</span><br />
          Enterprise Healthcare Node
        </div>
      </aside>

      <div className="content-wrapper">
        <header className="topbar-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#64748b' }}>
            <span>Workspace</span>
            <span>/</span>
            <strong style={{ color: '#0f172a' }}>{title}</strong>
          </div>
          <span className="live-dot">Live & Connected</span>
        </header>

        <main className="content">
          <div className="page-head">
            <div>
              <span className="eyebrow">{kicker}</span>
              <h1>{title}</h1>
            </div>
            <Link to="/dashboard" style={{ fontSize: '13px', fontWeight: '600', color: 'var(--primary)' }}>
              ← Return to Dashboard
            </Link>
          </div>
          {children}
        </main>
      </div>
    </div>
  )
}

export function Status({ value }) {
  const norm = String(value || '').toLowerCase().replace(/\s+/g, '-')
  return <span className={`status status-${norm}`}>{value}</span>
}
