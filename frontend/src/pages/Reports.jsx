import { useEffect, useState } from 'react'
import api from '../api/axiosConfig'
import Layout from '../components/Layout'

export default function Reports() {
  const [stats, setStats] = useState(null)
  const [report, setReport] = useState(null)
  const [message, setMessage] = useState('')
  const today = new Date().toISOString().slice(0, 10)
  const monthStart = `${today.slice(0, 8)}01`

  useEffect(() => {
    Promise.all([
      api.get('/reports/dashboard'),
      api.get('/reports/sales', { params: { from: monthStart, to: today } })
    ])
      .then(([statsResponse, reportResponse]) => {
        setStats(statsResponse.data)
        setReport(reportResponse.data)
      })
      .catch(error => {
        setMessage(error.response?.data?.error || 'Admin access required for reports.')
      })
  }, [monthStart, today])

  return (
    <Layout title="Financial Analytics & Reports" kicker="EXECUTIVE INTELLIGENCE">
      {message && <p className="notice">{message}</p>}

      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '28px' }}>
          <div className="panel" style={{ marginBottom: 0 }}>
            <span className="eyebrow">TODAY SALES</span>
            <h2 style={{ fontSize: '32px', fontWeight: '800', margin: '6px 0 0', color: 'var(--primary)' }}>{stats.todaySales || 0}</h2>
          </div>
          <div className="panel" style={{ marginBottom: 0 }}>
            <span className="eyebrow">TODAY REVENUE</span>
            <h2 style={{ fontSize: '32px', fontWeight: '800', margin: '6px 0 0', color: 'var(--teal)' }}>${(Number(stats.todayRevenue || 0)).toFixed(2)}</h2>
          </div>
          <div className="panel" style={{ marginBottom: 0 }}>
            <span className="eyebrow">LOW STOCK ALERTS</span>
            <h2 style={{ fontSize: '32px', fontWeight: '800', margin: '6px 0 0', color: 'var(--danger)' }}>{stats.lowStockCount || 0}</h2>
          </div>
          <div className="panel" style={{ marginBottom: 0 }}>
            <span className="eyebrow">PENDING QUEUE</span>
            <h2 style={{ fontSize: '32px', fontWeight: '800', margin: '6px 0 0', color: 'var(--warning)' }}>{stats.pendingOrders || 0}</h2>
          </div>
        </div>
      )}

      {report && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Month-to-Date Growth Comparison</h2>
              <p>Performance comparison against previous monthly cycle.</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
            <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '12px', color: '#64748b', textTransform: 'uppercase', fontWeight: '700' }}>Invoiced Total</span>
              <h3 style={{ fontSize: '26px', fontWeight: '800', color: '#0f172a', margin: '6px 0' }}>${Number(report.invoiced || 0).toFixed(2)}</h3>
              <p style={{ fontSize: '13px', color: '#64748b' }}>{report.invoiceCount} invoices generated</p>
            </div>

            <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '12px', color: '#64748b', textTransform: 'uppercase', fontWeight: '700' }}>Collected Revenue</span>
              <h3 style={{ fontSize: '26px', fontWeight: '800', color: 'var(--teal)', margin: '6px 0' }}>${Number(report.collected || 0).toFixed(2)}</h3>
              <p style={{ fontSize: '13px', color: Number(report.changePercent || 0) >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: '600' }}>
                {Number(report.changePercent || 0) >= 0 ? '▲ +' : '▼ '}{Number(report.changePercent || 0).toFixed(1)}% vs previous period
              </p>
            </div>
          </div>
        </section>
      )}
    </Layout>
  )
}
