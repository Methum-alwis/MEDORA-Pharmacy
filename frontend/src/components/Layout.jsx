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
import BrandLogoMark from './BrandLogoMark'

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
            <BrandLogoMark className="w-10 h-10 shrink-0" />
            <div className="brand-text">
              <h2 style={{ color: '#202C39', letterSpacing: '0.05em', fontWeight: 900 }}>MEDORA</h2>
              <small>Pharmacy</small>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-2 rounded-lg text-[#666C78] hover:bg-[#E8F4FF] hover:text-[#35ADFA]"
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

          <div className="my-3 border-t border-[#E5ECF4]" />

          <Link to="/" onClick={() => setMobileOpen(false)}>
            <Store className="w-4 h-4 shrink-0" />
            <span>Public Storefront</span>
          </Link>
        </nav>

        <div className="sidebar-foot">
          <div className="flex items-center gap-1.5 text-[#35ADFA] font-bold mb-0.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>NMRA COMPLIANT</span>
          </div>
          MEDORA Pharmacy &middot; Your Health. Our Priority.
        </div>
      </aside>

      <div className="content-wrapper">
        <header className="topbar-header">
          <div className="flex items-center gap-3 text-sm text-[#666C78]">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E5ECF4] text-[#292B31] hover:bg-[#F2F9FF]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="hidden sm:inline">MEDORA Workspace</span>
            <span className="hidden sm:inline">/</span>
            <strong className="text-[#292B31] font-bold">{title}</strong>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/login"
              className="text-xs font-bold text-[#666C78] hover:text-[#35ADFA] px-3 py-1.5 rounded-lg border border-[#E5ECF4] hover:border-[#93D2FD] bg-white transition-colors"
            >
              Portal Login
            </a>
            <span className="live-dot">Live &amp; Connected</span>
          </div>
        </header>

        <main className="content">
          <AnimatedPage>
            <div
              className="rounded-2xl p-6 sm:p-7 mb-7 text-white flex flex-wrap items-center justify-between gap-4 shadow-lg"
              style={{ background: 'linear-gradient(125deg, #7FD2DB 0%, #4EC1F5 48%, #35ADFA 100%)' }}
            >
              <div>
                <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full bg-white/20 border border-white/30 mb-2">
                  {kicker}
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {title}
                </h1>
              </div>
              {location.pathname !== '/dashboard' && (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#292B31] hover:text-[#1D96E8] bg-white hover:bg-[#F2F9FF] px-4 py-2.5 rounded-full shadow-sm transition-colors"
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
