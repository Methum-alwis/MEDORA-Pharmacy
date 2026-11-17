import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  ShoppingCart,
  FileText,
  Package,
  CreditCard,
  BarChart3,
  Store,
  Menu,
  X,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react'
import { AnimatedPage } from './MotionPrimitives'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/orders', label: 'Orders & Fulfillment', icon: ShoppingCart },
  { to: '/prescriptions', label: 'Prescriptions', icon: FileText },
  { to: '/inventory', label: 'Medicine Inventory', icon: Package },
  { to: '/billing', label: 'Billing & POS', icon: CreditCard },
  { to: '/reports', label: 'Analytics & Reports', icon: BarChart3 },
]

export default function Layout({ title, kicker, children }) {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="app-shell">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Clinical Deep-Teal Sidebar */}
      <aside
        className={`sidebar ${
          mobileOpen ? '!flex fixed inset-y-0 left-0 z-50 w-72' : ''
        }`}
      >
        <div className="flex items-center justify-between">
          <Link className="brand flex-1" to="/dashboard" onClick={() => setMobileOpen(false)}>
            <div className="brand-mark">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v18M3 12h18" />
              </svg>
            </div>
            <div className="brand-text">
              <h2>Northstar</h2>
              <small>Pharmacy OS</small>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-2 rounded-lg text-teal-200 hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="nav-links" aria-label="Pharmacy staff navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = location.pathname === item.to
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={active ? 'active' : ''}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            )
          })}

          <div className="my-3 border-t border-white/10" />

          <Link to="/" onClick={() => setMobileOpen(false)}>
            <Store className="w-4 h-4 shrink-0" />
            <span>Public Storefront</span>
          </Link>
        </nav>

        <div className="sidebar-foot">
          <div className="flex items-center gap-1.5 text-emerald-300 font-bold mb-0.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>NMRA COMPLIANT</span>
          </div>
          Northstar Clinical Workspace
        </div>
      </aside>

      <div className="content-wrapper">
        <header className="topbar-header">
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="hidden sm:inline">Northstar Workspace</span>
            <span className="hidden sm:inline">/</span>
            <strong className="text-slate-900 font-bold">{title}</strong>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/login"
              className="text-xs font-bold text-slate-600 hover:text-teal-800 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-teal-200 bg-white transition-colors"
            >
              Portal Login
            </a>
            <span className="live-dot">Live &amp; Connected</span>
          </div>
        </header>

        <main className="content">
          <AnimatedPage>
            <div className="page-head">
              <div>
                <span className="eyebrow">{kicker}</span>
                <h1>{title}</h1>
              </div>
              {location.pathname !== '/dashboard' && (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 hover:text-teal-950 bg-teal-50 px-3.5 py-2 rounded-xl border border-teal-200 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Return to Dashboard</span>
                </Link>
              )}
            </div>
            {children}
          </AnimatedPage>
        </main>
      </div>
    </div>
  )
}

export function Status({ value }) {
  const norm = String(value || '').toLowerCase().replace(/\s+/g, '-')
  return <span className={`status status-${norm}`}>{value}</span>
}
