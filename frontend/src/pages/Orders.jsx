import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../api/axiosConfig'
import Layout, { Status } from '../components/Layout'

/* ─────────────────────────────────────────────
   Small helper components
───────────────────────────────────────────── */
function OrderTypeBadge({ type }) {
  const isPrescription = type === 'PRESCRIPTION'
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '4px',
      padding: '3px 9px', borderRadius: '9999px',
      fontSize: '11px', fontWeight: '700', letterSpacing: '0.03em',
      background: isPrescription ? '#ede9fe' : '#dbeafe',
      color: isPrescription ? '#6d28d9' : '#1d4ed8',
      border: `1px solid ${isPrescription ? '#c4b5fd' : '#93c5fd'}`,
    }}>
      {isPrescription ? '📋 Rx' : '💊 OTC'}
    </span>
  )
}

function PaymentBadge({ status }) {
  if (!status) return <span style={{ fontSize: '12px', color: '#94a3b8' }}>— Not Billed</span>
  const map = {
    PAID:          { bg: '#ecfdf5', color: '#065f46', border: '#a7f3d0', label: '✓ Paid' },
    PARTIALLY_PAID:{ bg: '#fffbeb', color: '#92400e', border: '#fde68a', label: '½ Partial' },
    ISSUED:        { bg: '#eff6ff', color: '#1e40af', border: '#bfdbfe', label: '● Issued' },
    VOID:          { bg: '#f1f5f9', color: '#64748b', border: '#e2e8f0', label: '✕ Void' },
  }
  const s = map[status] || { bg: '#f1f5f9', color: '#64748b', border: '#e2e8f0', label: status }
  return (
    <span style={{
      display: 'inline-block', padding: '3px 9px', borderRadius: '9999px',
      fontSize: '11px', fontWeight: '700',
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
    }}>{s.label}</span>
  )
}

/* ─────────────────────────────────────────────
   Prescription image preview modal
───────────────────────────────────────────── */
function PrescriptionImageModal({ prescriptionId, fileName, onClose }) {
  const imgUrl = `/api/prescriptions/${prescriptionId}/file`
  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.75)',
        backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center',
        justifyContent: 'center', zIndex: 2000, padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#fff', borderRadius: '16px', padding: '24px',
          maxWidth: '700px', width: '100%', boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#0f172a' }}>Prescription Image</h3>
            {fileName && <p style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>{fileName}</p>}
          </div>
          <button
            onClick={onClose}
            style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', padding: '8px 14px', cursor: 'pointer', fontSize: '14px', color: '#475569' }}
          >✕ Close</button>
        </div>
        <img
          src={imgUrl}
          alt="Prescription"
          style={{ width: '100%', maxHeight: '60vh', objectFit: 'contain', borderRadius: '8px', border: '1px solid #e2e8f0' }}
          onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block' }}
        />
        <p style={{ display: 'none', color: '#ef4444', textAlign: 'center', padding: '40px 0', fontSize: '14px' }}>
          ⚠ Prescription image not available or is not a viewable image file.
          <br />
          <a href={imgUrl} target="_blank" rel="noreferrer" style={{ color: '#4f46e5', fontWeight: '600' }}>Download file instead →</a>
        </p>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────
   Inline prescription detail panel
───────────────────────────────────────────── */
function PrescriptionDetail({ order, onViewImage }) {
  return (
    <div style={{
      marginTop: '10px', padding: '12px 16px', borderRadius: '10px',
      background: '#ede9fe', border: '1px solid #c4b5fd',
    }}>
      <p style={{ fontSize: '12px', fontWeight: '700', color: '#6d28d9', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        📋 Prescription Details
      </p>
      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', fontSize: '13px', color: '#4c1d95', alignItems: 'center' }}>
        <span><strong>Rx ID:</strong> #{order.prescriptionId}</span>
        {order.doctorName && <span><strong>Doctor:</strong> {order.doctorName}</span>}
        {order.prescriptionStatus && <span><strong>Rx Status:</strong> {order.prescriptionStatus}</span>}
        <button
          onClick={() => onViewImage(order)}
          style={{
            background: '#6d28d9', color: '#fff', border: 'none', borderRadius: '6px',
            padding: '4px 12px', fontSize: '12px', fontWeight: '600', cursor: 'pointer',
          }}
        >🖼 View Image</button>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────
   Single order row (expandable)
───────────────────────────────────────────── */
function OrderRow({ order, onAction, onViewImage }) {
  const [expanded, setExpanded] = useState(false)

  const medicines = (order.items || []).length > 0
    ? order.items.map(it => `${it.medicineName} ×${it.quantity}`).join(', ')
    : <span style={{ color: '#94a3b8', fontSize: '12px' }}>No items</span>

  const total = Number(order.total || 0)
  const date = order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  }) : '—'

  const isPrescription = order.orderType === 'PRESCRIPTION'
  const canAct = order.orderStatus !== 'DISPENSED' && order.orderStatus !== 'CANCELLED'

  return (
    <article style={{
      background: '#ffffff',
      border: `1px solid ${expanded ? '#a5b4fc' : 'var(--border)'}`,
      borderRadius: '12px', padding: '14px 18px',
      transition: 'all 0.2s ease',
      boxShadow: expanded ? '0 0 0 3px rgba(99,102,241,0.08)' : 'var(--shadow-sm)',
    }}>
      {/* ── Main columns ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '96px 140px 80px 1fr 74px 100px 100px 76px 32px', gap: '10px', alignItems: 'center' }}>

        {/* Order ID */}
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: '700', color: 'var(--primary)' }}>
          {order.orderNumber}
        </span>

        {/* Customer */}
        <div>
          <p style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{order.customerName}</p>
          <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0 }}>@{order.customerUsername}</p>
        </div>

        {/* Type badge */}
        <OrderTypeBadge type={order.orderType} />

        {/* Medicines summary */}
        <p style={{ fontSize: '12px', color: '#475569', margin: 0, lineHeight: 1.4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {medicines}
        </p>

        {/* Total */}
        <p style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', margin: 0, textAlign: 'right' }}>
          ${total.toFixed(2)}
        </p>

        {/* Payment status */}
        <PaymentBadge status={order.paymentStatus} />

        {/* Order status */}
        <Status value={order.orderStatus} />

        {/* Date */}
        <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0 }}>{date}</p>

        {/* Expand toggle */}
        <button
          onClick={() => setExpanded(e => !e)}
          title={expanded ? 'Collapse' : 'Expand details'}
          style={{
            background: expanded ? '#eef2ff' : '#f8fafc',
            border: `1px solid ${expanded ? '#a5b4fc' : '#e2e8f0'}`,
            borderRadius: '6px', width: '30px', height: '30px', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '12px', color: expanded ? 'var(--primary)' : '#64748b',
            transition: 'all 0.15s', flexShrink: 0,
          }}
        >{expanded ? '▲' : '▼'}</button>
      </div>

      {/* ── Expanded section ── */}
      {expanded && (
        <div style={{ marginTop: '14px', borderTop: '1px solid #f1f5f9', paddingTop: '14px' }}>

          {/* Items detail table */}
          {(order.items || []).length > 0 && (
            <div style={{ marginBottom: '12px' }}>
              <p style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                Order Items
              </p>
              <div style={{ background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9' }}>
                      {['Medicine', 'SKU', 'Qty', 'Unit Price', 'Subtotal'].map((h, i) => (
                        <th key={i} style={{ padding: '8px 12px', textAlign: i >= 2 ? 'right' : 'left', color: '#64748b', fontWeight: '600', fontSize: '11px', borderBottom: '1px solid #e2e8f0' }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item, i) => (
                      <tr key={item.id || i} style={{ borderBottom: i < order.items.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                        <td style={{ padding: '8px 12px', fontWeight: '600', color: '#0f172a' }}>{item.medicineName}</td>
                        <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#94a3b8' }}>{item.medicineSku || '—'}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right' }}>{item.quantity}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right' }}>${Number(item.unitPrice || 0).toFixed(2)}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: '700', color: '#0f172a' }}>${Number(item.subtotal || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Prescription detail (Rx orders only) */}
          {isPrescription && order.prescriptionId && (
            <PrescriptionDetail order={order} onViewImage={onViewImage} />
          )}

          {/* Notes */}
          {order.notes && (
            <p style={{ marginTop: '10px', fontSize: '12px', color: '#64748b', fontStyle: 'italic' }}>
              📝 Notes: {order.notes}
            </p>
          )}

          {/* Action buttons */}
          {canAct && (
            <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {order.orderStatus === 'PENDING' && (
                <button className="button-small" style={{ background: '#0ea5e9' }}
                  onClick={() => onAction(order.id, 'status', { status: 'CONFIRMED' })}>
                  ✓ Confirm
                </button>
              )}
              {(order.orderStatus === 'PENDING' || order.orderStatus === 'CONFIRMED') && (
                <button className="button-small" style={{ background: '#10b981' }}
                  onClick={() => onAction(order.id, 'status', { status: 'READY' })}>
                  ✔ Mark Ready
                </button>
              )}
              <button className="button-small" style={{ background: '#8b5cf6' }}
                onClick={() => onAction(order.id, 'dispense')}>
                💊 Dispense
              </button>
              <button className="button-small danger"
                onClick={() => onAction(order.id, 'cancel')}>
                ✕ Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </article>
  )
}

/* ─────────────────────────────────────────────
   Create Order side-panel
───────────────────────────────────────────── */
function CreateOrderPanel({ medicines, onCreated }) {
  const [form, setForm] = useState({ customerId: '', prescriptionId: '', medicineId: '', quantity: 1, notes: '' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  const submit = async e => {
    e.preventDefault()
    if (!form.customerId || !form.medicineId) {
      setMsg({ ok: false, text: 'Customer ID and medicine are required.' })
      return
    }
    setBusy(true)
    try {
      await api.post('/orders', {
        customerId: Number(form.customerId),
        prescriptionId: form.prescriptionId ? Number(form.prescriptionId) : null,
        notes: form.notes,
        items: [{ medicineId: Number(form.medicineId), quantity: Number(form.quantity) }],
      })
      setMsg({ ok: true, text: 'Order created successfully.' })
      setForm({ customerId: '', prescriptionId: '', medicineId: '', quantity: 1, notes: '' })
      onCreated()
    } catch (err) {
      setMsg({ ok: false, text: err.response?.data?.error || err.response?.data?.message || 'Order creation failed.' })
    } finally { setBusy(false) }
  }

  return (
    <section className="panel" style={{ position: 'sticky', top: '20px' }}>
      <div className="panel-head">
        <div>
          <h2>Create Order</h2>
          <p>Add Prescription ID to link an Rx.</p>
        </div>
      </div>

      {msg && (
        <p style={{
          padding: '10px 14px', borderRadius: '8px', fontSize: '13px', marginBottom: '12px',
          background: msg.ok ? '#ecfdf5' : '#fef2f2',
          color: msg.ok ? '#065f46' : '#991b1b',
          border: `1px solid ${msg.ok ? '#a7f3d0' : '#fecaca'}`,
        }}>{msg.text}</p>
      )}

      <form className="stack-form" onSubmit={submit}>
        <label>
          Customer User ID
          <input required value={form.customerId} placeholder="e.g. 1"
            onChange={e => setForm({ ...form, customerId: e.target.value })} />
        </label>

        <label>
          Prescription ID <span style={{ color: '#94a3b8', fontSize: '11px' }}>(optional)</span>
          <input value={form.prescriptionId} placeholder="e.g. 3"
            onChange={e => setForm({ ...form, prescriptionId: e.target.value })} />
        </label>

        <label>
          Medication
          <select required value={form.medicineId} onChange={e => setForm({ ...form, medicineId: e.target.value })}>
            <option value="">Select medicine…</option>
            {medicines.map(m => (
              <option key={m.id} value={m.id}>
                {m.name} — {m.stockQuantity} in stock (${Number(m.unitPrice).toFixed(2)})
              </option>
            ))}
          </select>
        </label>

        <label>
          Quantity
          <input type="number" min="1" required value={form.quantity}
            onChange={e => setForm({ ...form, quantity: e.target.value })} />
        </label>

        <label>
          Notes
          <textarea value={form.notes} placeholder="Special instructions…"
            onChange={e => setForm({ ...form, notes: e.target.value })} />
        </label>

        <button type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit Order'}</button>
      </form>
    </section>
  )
}

/* ─────────────────────────────────────────────
   Main Orders page
───────────────────────────────────────────── */
export default function Orders() {
  const [orders, setOrders] = useState([])
  const [medicines, setMedicines] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [imgModal, setImgModal] = useState(null)

  // Filters (status/query/dates sent to backend; type is client-side)
  const [filterStatus, setFilterStatus] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterQuery, setFilterQuery] = useState('')
  const [filterFrom, setFilterFrom] = useState('')
  const [filterTo, setFilterTo] = useState('')

  const toastTimer = useRef(null)

  const showToast = (text, ok = true) => {
    setToast({ text, ok })
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 4500)
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (filterStatus) params.status = filterStatus
      if (filterQuery.trim()) params.query = filterQuery.trim()
      if (filterFrom) params.fromDate = filterFrom
      if (filterTo) params.toDate = filterTo

      const [ordersRes, medsRes] = await Promise.all([
        api.get('/orders/summary', { params }),
        api.get('/inventory').catch(() => ({ data: [] })),
      ])
      setOrders(ordersRes.data || [])
      setMedicines(medsRes.data || [])
    } catch (err) {
      showToast(err.response?.data?.message || err.response?.data?.error || 'Could not load orders. Ensure you are signed in.', false)
    } finally { setLoading(false) }
  }, [filterStatus, filterQuery, filterFrom, filterTo])

  useEffect(() => { load() }, [load])

  const handleAction = async (id, action, body) => {
    try {
      await api({
        method: action === 'dispense' ? 'post' : 'put',
        url: `/orders/${id}/${action}`,
        data: body,
      })
      showToast(action === 'dispense' ? '✔ Order dispensed — stock deducted.' : '✔ Order updated successfully.', true)
      load()
    } catch (err) {
      showToast(err.response?.data?.error || err.response?.data?.message || 'Order action failed.', false)
    }
  }

  // Client-side filter by order type
  const displayed = filterType ? orders.filter(o => o.orderType === filterType) : orders

  const rxCount     = orders.filter(o => o.orderType === 'PRESCRIPTION').length
  const normalCount = orders.filter(o => o.orderType === 'NORMAL').length

  return (
    <Layout title="Orders &amp; Fulfillment" kicker="FULFILLMENT DESK">

      {/* Toast */}
      {toast && (
        <div style={{
          padding: '12px 18px', borderRadius: '10px', marginBottom: '16px',
          background: toast.ok ? '#ecfdf5' : '#fef2f2',
          color: toast.ok ? '#065f46' : '#991b1b',
          border: `1px solid ${toast.ok ? '#a7f3d0' : '#fecaca'}`,
          fontWeight: '500', fontSize: '14px',
        }}>
          {toast.text}
        </div>
      )}

      {/* Summary chips */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '22px', flexWrap: 'wrap' }}>
        <div style={{ padding: '8px 16px', borderRadius: '10px', background: '#ede9fe', border: '1px solid #c4b5fd', fontSize: '13px', fontWeight: '700', color: '#6d28d9' }}>
          📋 {rxCount} Prescription Order{rxCount !== 1 ? 's' : ''}
        </div>
        <div style={{ padding: '8px 16px', borderRadius: '10px', background: '#dbeafe', border: '1px solid #93c5fd', fontSize: '13px', fontWeight: '700', color: '#1d4ed8' }}>
          💊 {normalCount} Normal Order{normalCount !== 1 ? 's' : ''}
        </div>
        <div style={{ padding: '8px 16px', borderRadius: '10px', background: '#f1f5f9', border: '1px solid #e2e8f0', fontSize: '13px', fontWeight: '700', color: '#475569' }}>
          📦 {orders.length} Total
        </div>
      </div>

      {/* Two-column layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '300px minmax(0, 1fr)', gap: '24px', alignItems: 'start' }}>

        {/* ─── Create order panel ─── */}
        <CreateOrderPanel medicines={medicines} onCreated={load} />

        {/* ─── Orders table ─── */}
        <section className="panel" style={{ padding: 0, minWidth: 0, overflow: 'hidden' }}>
          {/* Toolbar */}
          <div style={{
            padding: '18px 22px', borderBottom: '1px solid var(--border)',
            display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center',
          }}>
            <h2 style={{ fontSize: '17px', fontWeight: '700', margin: 0, marginRight: 'auto' }}>
              All Orders
              <span className="count-pill" style={{ marginLeft: '8px' }}>{displayed.length}</span>
            </h2>

            <input
              type="search" placeholder="Customer name or ORD-…"
              value={filterQuery}
              onChange={e => setFilterQuery(e.target.value)}
              style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px', width: '190px' }}
            />

            <select value={filterType} onChange={e => setFilterType(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px' }}>
              <option value="">All Types</option>
              <option value="PRESCRIPTION">📋 Prescription</option>
              <option value="NORMAL">💊 Normal</option>
            </select>

            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px' }}>
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="READY">Ready</option>
              <option value="DISPENSED">Dispensed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <input type="date" value={filterFrom} onChange={e => setFilterFrom(e.target.value)} title="From date"
                style={{ padding: '7px 8px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
              <span style={{ color: '#94a3b8', fontSize: '12px' }}>→</span>
              <input type="date" value={filterTo} onChange={e => setFilterTo(e.target.value)} title="To date"
                style={{ padding: '7px 8px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
            </div>

            <button onClick={load}
              style={{ padding: '7px 14px', borderRadius: '8px', background: '#f1f5f9', border: '1px solid #e2e8f0', fontSize: '13px', cursor: 'pointer', fontWeight: '600', color: '#475569' }}>
              ↺ Refresh
            </button>
          </div>

          {/* Horizontally scrollable table container */}
          <div style={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <div style={{ minWidth: '820px' }}>
              {/* Column header row */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '96px 140px 80px 1fr 74px 100px 100px 76px 32px',
                gap: '10px', padding: '10px 18px',
                background: '#f8fafc', borderBottom: '1px solid #f1f5f9',
              }}>
                {['ORDER ID', 'CUSTOMER', 'TYPE', 'MEDICINES', 'TOTAL', 'PAYMENT', 'STATUS', 'DATE', ''].map((h, i) => (
                  <span key={i} style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</span>
                ))}
              </div>

              {/* Rows */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px 14px' }}>
                {loading && (
                  <div style={{ textAlign: 'center', padding: '48px', color: '#94a3b8', fontSize: '14px' }}>
                    ⏳ Loading orders from database…
                  </div>
                )}
                {!loading && displayed.map(order => (
                  <OrderRow
                    key={order.id}
                    order={order}
                    onAction={handleAction}
                    onViewImage={o => setImgModal({ prescriptionId: o.prescriptionId, fileName: o.prescriptionFileName })}
                  />
                ))}
                {!loading && displayed.length === 0 && (
                  <div className="empty">
                    {filterStatus || filterType || filterQuery || filterFrom || filterTo
                      ? '🔍 No orders match the current filters.'
                      : '📭 No orders yet. Create the first one using the panel on the left.'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Prescription image modal */}
      {imgModal && (
        <PrescriptionImageModal
          prescriptionId={imgModal.prescriptionId}
          fileName={imgModal.fileName}
          onClose={() => setImgModal(null)}
        />
      )}
    </Layout>
  )
}
