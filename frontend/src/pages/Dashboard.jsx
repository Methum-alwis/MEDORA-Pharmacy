import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axiosConfig'

function Dashboard() {
  useEffect(() => {
    api.get('/dashboard/stats')
      .catch(() => {
        // Fallback for development without active session
      })
  }, [])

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
          <Link to="/dashboard" className="active">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
            <span>Dashboard</span>
          </Link>
          <Link to="/orders">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
            <span>Orders</span>
          </Link>
          <Link to="/prescriptions">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
            <span>Prescriptions</span>
          </Link>
          <Link to="/inventory">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path><path d="m3.3 7 8.7 5 8.7-5"></path><path d="M12 22V12"></path></svg>
            <span>Inventory</span>
          </Link>
          <Link to="/billing">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"></rect><line x1="2" y1="10" x2="22" y2="10"></line></svg>
            <span>Billing</span>
          </Link>
          <Link to="/reports">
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
            <span>Pharmacy Overview</span>
            <span>/</span>
            <strong style={{ color: '#0f172a' }}>Executive Dashboard</strong>
          </div>
          <span className="live-dot">Live & Connected</span>
        </header>

        <main className="content">
          <div className="page-head" style={{ marginBottom: '32px' }}>
            <div>
              <span className="eyebrow">COMMAND CENTER</span>
              <h1 style={{ fontSize: '32px', fontWeight: '800', letterSpacing: '-0.02em', marginTop: '4px' }}>
                Care, tracked precisely.
              </h1>
              <p style={{ color: '#64748b', fontSize: '15px', marginTop: '4px' }}>
                Unified pharmacy operations, prescription verification, and financial intelligence.
              </p>
            </div>
          </div>

          {/* Quick Nav Modules Grid */}
          <div className="dashboard-grid">
            <Link className="feature-tile tile-amber" to="/orders">
              <div>
                <span className="tile-number">MODULE 01</span>
                <h2>Orders & Fulfillment</h2>
                <p>Create, search, update, cancel, and dispense patient orders with automated stock deductions.</p>
              </div>
              <strong>Open Workspace →</strong>
            </Link>

            <Link className="feature-tile tile-rose" to="/prescriptions">
              <div>
                <span className="tile-number">MODULE 02</span>
                <h2>Prescription Queue</h2>
                <p>Review physician uploads, verify clinical dosages, and maintain traceable compliance histories.</p>
              </div>
              <strong>Review Queue →</strong>
            </Link>

            <Link className="feature-tile tile-sage" to="/inventory">
              <div>
                <span className="tile-number">MODULE 03</span>
                <h2>Live Inventory</h2>
                <p>Watch stock levels, threshold warnings, and transactional medicine quantity movements.</p>
              </div>
              <strong>View Stock Ledger →</strong>
            </Link>

            <Link className="feature-tile tile-sage" to="/billing">
              <div>
                <span className="tile-number">MODULE 04</span>
                <h2>Billing & Receipts</h2>
                <p>Generate checkout invoices, record client payments, and issue printable sales receipts.</p>
              </div>
              <strong>Open Invoicing →</strong>
            </Link>

            <Link className="feature-tile tile-rose" to="/reports">
              <div>
                <span className="tile-number">MODULE 05</span>
                <h2>Analytics & Reports</h2>
                <p>Compare period sales growth, collected revenue, and operational velocity in real time.</p>
              </div>
              <strong>View Financials →</strong>
            </Link>
          </div>
        </main>
      </div>
    </div>
  )
}

export default Dashboard
