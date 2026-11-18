import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ShoppingCart,
  FileText,
  Package,
  CreditCard,
  BarChart3,
  AlertTriangle,
  Receipt,
  TrendingUp,
  Clock,
  ArrowRight,
  Users,
} from 'lucide-react'
import api from '../api/axiosConfig'
import Layout from '../components/Layout'
import { formatLkr } from '../utils/catalogHelpers'
import { StaggerGrid, StaggerItem } from '../components/MotionPrimitives'

const WORKSPACE_MODULES = [
  {
    num: 'MODULE 01',
    title: 'Orders & Fulfillment',
    desc: 'Create, search, update, cancel, and dispense patient orders with automated FEFO stock deductions.',
    to: '/orders',
    cta: 'Open Orders',
    icon: ShoppingCart,
    accent: 'border-[#E5ECF4] hover:border-[#35ADFA] bg-white',
    iconBg: 'bg-[#E8F4FF] text-[#35ADFA]',
  },
  {
    num: 'MODULE 02',
    title: 'Prescription Queue',
    desc: 'Review physician uploads, verify clinical dosages, enforce rejection reasons, and maintain audit trails.',
    to: '/prescriptions',
    cta: 'Review Queue',
    icon: FileText,
    accent: 'border-[#E5ECF4] hover:border-[#35ADFA] bg-white',
    iconBg: 'bg-[#E8F4FF] text-[#35ADFA]',
  },
  {
    num: 'MODULE 03',
    title: 'Medicine Inventory',
    desc: 'Monitor stock quantities, restock batches, low-stock threshold alerts, and expiry schedules.',
    to: '/inventory',
    cta: 'Manage Stock',
    icon: Package,
    accent: 'border-[#E5ECF4] hover:border-[#35ADFA] bg-white',
    iconBg: 'bg-[#E8F4FF] text-[#35ADFA]',
  },
  {
    num: 'MODULE 04',
    title: 'Billing & POS Receipts',
    desc: 'Generate checkout invoices from dispensed orders, record cash/card payments, and print receipts.',
    to: '/billing',
    cta: 'Open Billing',
    icon: CreditCard,
    accent: 'border-[#E5ECF4] hover:border-[#35ADFA] bg-white',
    iconBg: 'bg-[#E8F4FF] text-[#35ADFA]',
  },
  {
    num: 'MODULE 05',
    title: 'Analytics & Reports',
    desc: 'Track completed-sale revenue, transaction counts, inventory health, and exportable pharmacy reports.',
    to: '/reports',
    cta: 'View Analytics',
    icon: BarChart3,
    accent: 'border-[#E5ECF4] hover:border-[#35ADFA] bg-white',
    iconBg: 'bg-[#E8F4FF] text-[#35ADFA]',
  },
  {
    num: 'MODULE 06',
    title: 'Staff & User Directory',
    desc: 'Manage role-based permissions, pharmacist accounts, customer profiles, and admin activity logs.',
    href: '/admin/users',
    cta: 'Open Directory',
    icon: Users,
    accent: 'border-[#E5ECF4] hover:border-[#35ADFA] bg-white',
    iconBg: 'bg-[#F2F6FA] text-[#292B31]',
  },
]

function Dashboard() {
  const [stats, setStats] = useState(null)
  const [authNotice, setAuthNotice] = useState(false)

  useEffect(() => {
    api
      .get('/dashboard/stats')
      .then((res) => {
        setStats(res.data)
        setAuthNotice(false)
      })
      .catch(() => {
        setAuthNotice(true)
      })
  }, [])

  return (
    <Layout title="Executive Dashboard" kicker="MEDORA COMMAND CENTER">
      {authNotice && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3">
          <span>
            <strong>Staff Session Required:</strong> Sign in with an Admin, Pharmacist, or Cashier account to load live dashboard KPIs.
          </span>
          <a
            href="/login"
            className="px-4 py-2 rounded-full bg-[#35ADFA] hover:bg-[#1D96E8] text-white text-xs font-bold transition-colors"
          >
            Sign In &rarr;
          </a>
        </div>
      )}

      {/* Live KPI Summary Row */}
      <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StaggerItem>
          <div className="p-5 rounded-2xl bg-white border border-[#E5ECF4] hover:border-[#93D2FD] shadow-soft transition-colors">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Today&apos;s Completed Revenue
              </span>
              <div className="w-9 h-9 rounded-xl bg-[#E8F4FF] text-[#35ADFA] flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 font-mono">
              {stats ? formatLkr(stats.todayRevenue) : '—'}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Net completed-sale revenue (LKR)
            </p>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-soft">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Pending Orders
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 font-mono">
              {stats ? stats.pendingOrders : '—'}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Awaiting verification or dispensing
            </p>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-soft">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Low Stock Alerts
              </span>
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 font-mono">
              {stats ? stats.lowStockCount : '—'}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Medicines at or below threshold
            </p>
          </div>
        </StaggerItem>

        <StaggerItem>
          <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-soft">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Unpaid Invoices
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-slate-900 font-mono">
              {stats ? stats.unpaidInvoices : '—'}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Open invoices awaiting settlement
            </p>
          </div>
        </StaggerItem>
      </StaggerGrid>

      {/* Operational Modules Grid */}
      <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {WORKSPACE_MODULES.map((mod) => {
          const Icon = mod.icon
          const inner = (
            <div
              className={`h-full rounded-2xl border p-6 shadow-card hover:shadow-card-hover transition-all hover:-translate-y-1 flex flex-col justify-between gap-5 ${mod.accent}`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${mod.iconBg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-extrabold tracking-widest text-slate-400">
                    {mod.num}
                  </span>
                </div>
                <h2 className="text-lg font-extrabold text-slate-900">{mod.title}</h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                  {mod.desc}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D96E8]">
                <span>{mod.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          )

          return (
            <StaggerItem key={mod.num}>
              {mod.to ? (
                <Link to={mod.to} className="block h-full">
                  {inner}
                </Link>
              ) : (
                <a href={mod.href} className="block h-full">
                  {inner}
                </a>
              )}
            </StaggerItem>
          )
        })}
      </StaggerGrid>
    </Layout>
  )
}

export default Dashboard
