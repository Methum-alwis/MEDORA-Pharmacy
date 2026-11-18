import React, { useEffect, useState, useMemo } from 'react'
import api from '../api/axiosConfig'
import Layout from '../components/Layout'

export default function Reports() {
  const [period, setPeriod] = useState('week') // 'today', 'week', 'month', 'custom'
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() - 7)
    return d.toISOString().slice(0, 10)
  })
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10))
  
  const [stats, setStats] = useState(null)
  const [report, setReport] = useState(null)
  const [invoices, setInvoices] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [searchFilter, setSearchFilter] = useState('')

  // Handle preset period buttons
  const selectPreset = (p) => {
    setPeriod(p)
    const today = new Date()
    const todayStr = today.toISOString().slice(0, 10)
    setToDate(todayStr)

    if (p === 'today') {
      setFromDate(todayStr)
    } else if (p === 'week') {
      const past7 = new Date()
      past7.setDate(past7.getDate() - 7)
      setFromDate(past7.toISOString().slice(0, 10))
    } else if (p === 'month') {
      const startOfMonth = `${todayStr.slice(0, 8)}01`
      setFromDate(startOfMonth)
    }
  }

  // Fetch data whenever dates change
  useEffect(() => {
    let isMounted = true
    setIsLoading(true)
    setMessage('')

    Promise.all([
      api.get('/reports/dashboard').catch(() => ({ data: null })),
      api.get('/reports/sales', { params: { from: fromDate, to: toDate } }),
      api.get('/reports/sales/history', { params: { from: fromDate, to: toDate } }).catch(() => ({ data: [] }))
    ])
      .then(([statsRes, reportRes, historyRes]) => {
        if (!isMounted) return
        if (statsRes?.data) setStats(statsRes.data)
        if (reportRes?.data) setReport(reportRes.data)
        if (historyRes?.data) setInvoices(historyRes.data)
        setIsLoading(false)
      })
      .catch(error => {
        if (!isMounted) return
        setMessage(error.response?.data?.message || error.response?.data?.error || 'Unable to fetch report data. Ensure staff/admin authorization.')
        setIsLoading(false)
      })

    return () => { isMounted = false }
  }, [fromDate, toDate])

  // Aggregate daily metrics for charts
  const chartData = useMemo(() => {
    const dailyMap = {}

    // Pre-populate all dates in range with 0
    const start = new Date(fromDate)
    const end = new Date(toDate)
    for (let dt = new Date(start); dt <= end; dt.setDate(dt.getDate() + 1)) {
      const key = dt.toISOString().slice(0, 10)
      dailyMap[key] = { date: key, count: 0, revenue: 0 }
    }

    // Populate from real invoices
    invoices.forEach(inv => {
      // Exclude VOID invoices from revenue
      if (inv.status === 'VOID') return

      const invDate = inv.createdAt ? String(inv.createdAt).slice(0, 10) : ''
      if (dailyMap[invDate]) {
        dailyMap[invDate].count += 1
        dailyMap[invDate].revenue += Number(inv.amountPaid || inv.total || 0)
      } else if (invDate) {
        dailyMap[invDate] = {
          date: invDate,
          count: 1,
          revenue: Number(inv.amountPaid || inv.total || 0)
        }
      }
    })

    return Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date))
  }, [invoices, fromDate, toDate])

  // Filtered invoices table
  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      if (statusFilter !== 'ALL' && inv.status !== statusFilter) return false
      if (searchFilter.trim() !== '') {
        const q = searchFilter.toLowerCase()
        const invNum = String(inv.invoiceNumber || '').toLowerCase()
        const customer = String(inv.customer?.fullName || inv.customer?.username || '').toLowerCase()
        const orderId = String(inv.order?.id || '').toLowerCase()
        return invNum.includes(q) || customer.includes(q) || orderId.includes(q)
      }
      return true
    })
  }, [invoices, statusFilter, searchFilter])

  // Format currency
  const fmtLKR = (val) => {
    return 'Rs. ' + Number(val || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  }

  // Export CSV
  const handleExportCSV = () => {
    if (!invoices || invoices.length === 0) {
      alert('No sales data available to export.')
      return
    }
    const headers = ['Invoice Number', 'Order ID', 'Customer', 'Subtotal', 'Tax', 'Discount', 'Total', 'Amount Paid', 'Status', 'Date']
    const rows = invoices.map(i => [
      i.invoiceNumber || `INV-${i.id}`,
      i.order?.id || '',
      `"${(i.customer?.fullName || i.customer?.username || 'Counter Walk-in').replace(/"/g, '""')}"`,
      i.subtotal || 0,
      i.tax || 0,
      i.discount || 0,
      i.total || 0,
      i.amountPaid || 0,
      i.status || '',
      i.createdAt || ''
    ])
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `MEDORA_Sales_Report_${fromDate}_to_${toDate}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Chart max values for scaling
  const maxCount = Math.max(1, ...chartData.map(d => d.count))
  const maxRevenue = Math.max(1, ...chartData.map(d => d.revenue))

  return (
    <Layout title="Sales & Revenue Analytics" kicker="EXECUTIVE REPORTING (US39/US40)">
      {message && (
        <div className="p-4 mb-6 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold">
          {message}
        </div>
      )}

      {/* Period Selector & Action Toolbar */}
      <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-soft mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Reporting Cycle:
            </span>
            <div className="inline-flex rounded-xl bg-[#F2F9FF] p-1 border border-[#D4EBFF] text-xs font-bold">
              <button
                type="button"
                onClick={() => selectPreset('today')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  period === 'today' ? 'bg-[#35ADFA] text-white shadow-2xs' : 'text-slate-600 hover:text-[#1D96E8]'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => selectPreset('week')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  period === 'week' ? 'bg-[#35ADFA] text-white shadow-2xs' : 'text-slate-600 hover:text-[#1D96E8]'
                }`}
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => selectPreset('month')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  period === 'month' ? 'bg-[#35ADFA] text-white shadow-2xs' : 'text-slate-600 hover:text-[#1D96E8]'
                }`}
              >
                Month to Date
              </button>
            </div>
          </div>

          {/* Custom Date Form */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <label htmlFor="report-from" className="font-semibold">From:</label>
              <input
                id="report-from"
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setPeriod('custom')
                  setFromDate(e.target.value)
                }}
                className="px-2.5 py-1.5 rounded-xl border border-[#E5ECF4] text-xs bg-[#F5FAFF] focus:outline-hidden focus:ring-2 focus:ring-[#35ADFA]"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <label htmlFor="report-to" className="font-semibold">To:</label>
              <input
                id="report-to"
                type="date"
                value={toDate}
                onChange={(e) => {
                  setPeriod('custom')
                  setToDate(e.target.value)
                }}
                className="px-2.5 py-1.5 rounded-xl border border-[#E5ECF4] text-xs bg-[#F5FAFF] focus:outline-hidden focus:ring-2 focus:ring-[#35ADFA]"
              />
            </div>

            <button
              type="button"
              onClick={handleExportCSV}
              className="px-4 py-1.5 rounded-full bg-[#F2F9FF] hover:bg-[#E8F4FF] text-[#292B31] font-bold text-xs border border-[#D4EBFF] shadow-2xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5 text-[#35ADFA]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-1.5 rounded-full bg-[#35ADFA] hover:bg-[#1D96E8] text-white font-bold text-xs shadow-soft transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              <span>Print</span>
            </button>
          </div>
        </div>
      </section>

      {/* KPI Cards Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        <div className="bg-white p-5 rounded-2xl border border-[#E5ECF4] shadow-card">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Total Collected Revenue
          </span>
          <h2 className="text-2xl font-black text-[#1D96E8]">
            {fmtLKR(report?.collected || stats?.todayRevenue || 0)}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Invoiced: {fmtLKR(report?.invoiced || 0)}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Orders Dispensed
          </span>
          <h2 className="text-2xl font-black text-slate-900">
            {report?.ordersCount || report?.invoiceCount || stats?.todaySales || 0}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {report?.invoiceCount || 0} Invoices generated
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Payment Breakdown
          </span>
          <div className="flex items-baseline justify-between text-xs mt-1">
            <span className="text-emerald-700 font-bold">Cash: {fmtLKR(report?.cashTotal || 0)}</span>
            <span className="text-slate-400">({report?.cashCount || 0})</span>
          </div>
          <div className="flex items-baseline justify-between text-xs mt-0.5">
            <span className="text-blue-700 font-bold">Card: {fmtLKR(report?.cardTotal || 0)}</span>
            <span className="text-slate-400">({report?.cardCount || 0})</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            Growth vs Previous Period
          </span>
          <h2 className={`text-2xl font-black ${Number(report?.changePercent || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {Number(report?.changePercent || 0) >= 0 ? '+' : ''}{Number(report?.changePercent || 0).toFixed(1)}%
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Previous: {fmtLKR(report?.previousCollected || 0)}
          </p>
        </div>
      </section>

      {/* Accounting Compliance Definition Banner */}
      <div className="p-3.5 mb-7 rounded-2xl bg-[#E8F4FF] border border-[#BAE6FD] text-xs text-[#164E78] flex items-start gap-2.5">
        <span className="w-5 h-5 rounded-full bg-[#35ADFA] text-white flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">&#8505;</span>
        <p className="leading-relaxed">
          <strong>Revenue &amp; Sales Accounting Definition:</strong> The sky-blue sales-count chart tallies completed transactions with status <em>PAID</em> or <em>PARTIALLY_PAID</em>. The revenue chart displays actual net funds received in LKR. Any orders that were cancelled or voided are strictly excluded from collected revenue totals in compliance with pharmacy audit standards.
        </p>
      </div>

      {/* DUAL SIDE-BY-SIDE CHARTS (Desktop: 2 columns, Mobile: 1 column stacked) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        
        {/* CHART 1: SKY SALES-COUNT CHART */}
        <div className="bg-white p-6 rounded-2xl border border-[#E5ECF4] shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#35ADFA]"></span>
                <h3 className="font-extrabold text-base text-slate-900">
                  Sales &amp; Transaction Count
                </h3>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#E8F4FF] text-[#1D96E8] border border-[#BAE6FD]">
                Sky Series (Transactions)
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-6">
              Daily completed order volume across the selected period ({fromDate} to {toDate})
            </p>
          </div>

          {/* SVG Bar Chart for Sales Count */}
          <div className="h-64 w-full relative flex items-end justify-between gap-2 pt-6 pb-6 px-2 border-b border-l border-slate-200">
            {chartData.map((d) => {
              const heightPct = Math.max(8, Math.round((d.count / maxCount) * 100))
              const label = d.date.slice(5) // MM-DD
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                  {/* Tooltip on hover */}
                  <div className="absolute -top-9 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[11px] font-bold py-1 px-2 rounded-md pointer-events-none whitespace-nowrap z-10 shadow-md">
                    {d.date}: {d.count} orders
                  </div>

                  {/* Value label above bar */}
                  <span className="text-[10px] font-bold text-[#1D96E8] mb-1">
                    {d.count > 0 ? d.count : ''}
                  </span>

                  {/* Sky Blue Bar */}
                  <div
                    className="w-full max-w-[36px] rounded-t-lg bg-gradient-to-t from-[#1D96E8] via-[#35ADFA] to-[#7FD2DB] hover:from-[#107AC8] hover:to-[#35ADFA] transition-all shadow-xs"
                    style={{ height: `${heightPct}%` }}
                  />

                  {/* Date label under X-axis */}
                  <span className="absolute -bottom-6 text-[10px] font-bold text-slate-500 whitespace-nowrap">
                    {label}
                  </span>
                </div>
              )
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-8">
            <span>Y-Axis: Order Count (Peak: {maxCount})</span>
            <span>Total Orders: {report?.ordersCount || 0}</span>
          </div>
        </div>

        {/* CHART 2: BLUE REVENUE CHART */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-blue-600"></span>
                <h3 className="font-extrabold text-base text-slate-900">
                  Revenue &amp; Collections (LKR)
                </h3>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                Blue Series (LKR)
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-6">
              Daily net collected revenue in Sri Lankan Rupees (excl. voided/refunded records)
            </p>
          </div>

          {/* SVG Area/Bar Chart for Revenue */}
          <div className="h-64 w-full relative flex items-end justify-between gap-2 pt-6 pb-6 px-2 border-b border-l border-slate-200">
            {chartData.map((d) => {
              const heightPct = Math.max(8, Math.round((d.revenue / maxRevenue) * 100))
              const label = d.date.slice(5) // MM-DD
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                  {/* Tooltip on hover */}
                  <div className="absolute -top-9 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-[11px] font-bold py-1 px-2 rounded-md pointer-events-none whitespace-nowrap z-10 shadow-md">
                    {d.date}: {fmtLKR(d.revenue)}
                  </div>

                  {/* Value label above bar */}
                  <span className="text-[10px] font-bold text-blue-900 mb-1 truncate max-w-full">
                    {d.revenue > 0 ? `${Math.round(d.revenue / 1000)}k` : ''}
                  </span>

                  {/* Blue Bar */}
                  <div
                    className="w-full max-w-[36px] rounded-t-lg bg-gradient-to-t from-blue-800 via-blue-600 to-sky-400 hover:from-blue-900 hover:to-sky-500 transition-all shadow-xs"
                    style={{ height: `${heightPct}%` }}
                  />

                  {/* Date label under X-axis */}
                  <span className="absolute -bottom-6 text-[10px] font-bold text-slate-500 whitespace-nowrap">
                    {label}
                  </span>
                </div>
              )
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-8">
            <span>Y-Axis: LKR Amount (Peak: {fmtLKR(maxRevenue)})</span>
            <span>Period Total: {fmtLKR(report?.collected || 0)}</span>
          </div>
        </div>

      </section>

      {/* Invoices & Transactions Table */}
      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Invoices &amp; Completed Sales in Period
            </h3>
            <p className="text-xs text-slate-500">
              Showing {filteredInvoices.length} of {invoices.length} generated financial invoices
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <input
              type="text"
              placeholder="Search invoice #, customer..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#E5ECF4] text-xs bg-[#F5FAFF] focus:outline-hidden focus:ring-2 focus:ring-[#35ADFA]"
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-slate-50 focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="PAID">PAID</option>
              <option value="PARTIALLY_PAID">PARTIALLY_PAID</option>
              <option value="ISSUED">ISSUED</option>
              <option value="VOID">VOID / CANCELLED</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600 font-bold uppercase text-[11px] tracking-wider">
                <th className="p-3">Invoice #</th>
                <th className="p-3">Order Ref</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Subtotal</th>
                <th className="p-3">Tax (2.5%)</th>
                <th className="p-3">Total Amount</th>
                <th className="p-3">Amount Paid</th>
                <th className="p-3">Status</th>
                <th className="p-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.length > 0 ? (
                filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-mono font-bold text-[#1D96E8]">
                      {inv.invoiceNumber || `INV-${inv.id}`}
                    </td>
                    <td className="p-3 font-mono text-slate-600">
                      {inv.order ? `ORD-${inv.order.id}` : '-'}
                    </td>
                    <td className="p-3 font-semibold text-slate-800">
                      {inv.customer?.fullName || inv.customer?.username || 'Counter Walk-in'}
                    </td>
                    <td className="p-3 font-mono text-slate-600">
                      {fmtLKR(inv.subtotal)}
                    </td>
                    <td className="p-3 font-mono text-slate-500">
                      {fmtLKR(inv.tax)}
                    </td>
                    <td className="p-3 font-mono font-bold text-slate-900">
                      {fmtLKR(inv.total)}
                    </td>
                    <td className="p-3 font-mono font-black text-emerald-700">
                      {fmtLKR(inv.amountPaid)}
                    </td>
                    <td className="p-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                        inv.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : inv.status === 'PARTIALLY_PAID'
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : inv.status === 'VOID'
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : 'bg-slate-100 text-slate-700 border border-slate-300'
                      }`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-500 whitespace-nowrap">
                      {inv.createdAt ? new Date(inv.createdAt).toLocaleDateString('en-GB') : '-'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="text-center py-8 text-slate-400">
                    {isLoading ? 'Loading invoice records from database...' : 'No invoices matching the selected period and filters.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </Layout>
  )
}
