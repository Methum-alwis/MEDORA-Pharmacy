import { useCallback, useEffect, useState } from 'react'
import api from '../api/axiosConfig'
import Layout, { Status } from '../components/Layout'

export default function Billing() {
  const [invoices, setInvoices] = useState([])
  const [dispensedOrders, setDispensedOrders] = useState([])
  const [orderId, setOrderId] = useState('')
  const [discount, setDiscount] = useState('0.00')
  const [taxRate, setTaxRate] = useState('0.05')
  const [message, setMessage] = useState('')
  const [isSuccess, setIsSuccess] = useState(true)

  // Payment modal state
  const [payInvoice, setPayInvoice] = useState(null)
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState('CASH')
  const [payRef, setPayRef] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)

  const showToast = (msg, success = true) => {
    setMessage(msg)
    setIsSuccess(success)
    setTimeout(() => setMessage(''), 4500)
  }

  const loadData = useCallback(async () => {
    try {
      const [invRes, ordersRes] = await Promise.all([
        api.get('/billing/invoices'),
        api.get('/orders/summary').catch(() => ({ data: [] }))
      ])

      const invList = invRes.data || []
      setInvoices(invList)

      const invoicedIds = new Set(invList.map(i => i.order?.id))
      const available = (ordersRes.data || []).filter(o => o.orderStatus === 'DISPENSED' && !invoicedIds.has(o.id))
      setDispensedOrders(available)
    } catch (error) {
      showToast(error.response?.data?.message || 'Cashier or Admin role is required for invoicing.', false)
    }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const [discountType, setDiscountType] = useState('AMOUNT')
  const [tenderAmount, setTenderAmount] = useState('')

  const selectedOrder = dispensedOrders.find(o => String(o.id) === String(orderId))
  const itemsSubtotal = (selectedOrder?.items || []).reduce(
    (sum, it) => sum + (Number(it.unitPrice || 0) * Number(it.quantity || 0)),
    0
  )
  const rawDiscountNum = Number(discount) || 0
  const computedDiscount = discountType === 'PERCENTAGE'
    ? (itemsSubtotal * Math.min(100, Math.max(0, rawDiscountNum))) / 100
    : Math.min(itemsSubtotal, Math.max(0, rawDiscountNum))
  const taxableBase = Math.max(0, itemsSubtotal - computedDiscount)
  const currentTaxRate = Number(taxRate) >= 0 ? Number(taxRate) : 0.05
  const computedTax = taxableBase * currentTaxRate
  const computedTotal = taxableBase + computedTax
  const paidNum = parseFloat(tenderAmount) || 0
  const changeDue = Math.max(0, paidNum - computedTotal)
  const balanceDue = Math.max(0, computedTotal - paidNum)

  const generate = async event => {
    event.preventDefault()
    if (!orderId) {
      showToast('Please select a dispensed order.', false)
      return
    }

    try {
      await api.post('/billing/invoices', null, {
        params: {
          orderId: Number(orderId),
          discount: Number(discount) || 0,
          discountType: discountType,
          taxRate: Number(taxRate) || 0.05
        }
      })
      showToast('Invoice generated successfully.', true)
      setOrderId('')
      setDiscount('0.00')
      setDiscountType('AMOUNT')
      setTenderAmount('')
      loadData()
    } catch (error) {
      showToast(error.response?.data?.message || 'Invoice generation failed. Ensure order is in DISPENSED status.', false)
    }
  }

  const applyDiscountPreset = (pct) => {
    if (pct === 0) {
      setDiscountType('AMOUNT')
      setDiscount('0.00')
    } else {
      setDiscountType('PERCENTAGE')
      setDiscount(String(pct))
    }
  }

  const applyTaxPreset = (rate) => {
    setTaxRate(String(rate))
  }

  const handleTenderQuick = (amt) => {
    if (amt === 'exact') {
      setTenderAmount(computedTotal.toFixed(2))
    } else {
      let val = amt
      if (computedTotal > amt) {
        val = Math.ceil(computedTotal / amt) * amt
      }
      setTenderAmount(val.toFixed(2))
    }
  }

  const openPayModal = (invoice) => {
    const total = Number(invoice.total) || 0
    const paid = Number(invoice.amountPaid) || 0
    const balance = Math.max(0, total - paid)
    setPayInvoice(invoice)
    setPayAmount(balance.toFixed(2))
    setPayMethod('CASH')
    setPayRef('')
  }

  const submitPayment = async (e) => {
    e.preventDefault()
    if (!payInvoice) return
    setIsProcessing(true)

    try {
      await api.post(`/billing/invoices/${payInvoice.id}/payments`, {
        amount: Number(Number(payAmount).toFixed(2)),
        method: payMethod,
        reference: payRef.trim() || null
      })
      showToast(`Payment of $${Number(payAmount).toFixed(2)} recorded successfully via ${payMethod}.`, true)
      setPayInvoice(null)
      loadData()
    } catch (error) {
      showToast(error.response?.data?.message || 'Payment recording failed.', false)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <Layout title="Billing & Invoicing" kicker="FINANCIAL POINT OF SALE">
      {message && (
        <p className={`notice ${isSuccess ? 'notice-success' : 'notice-error'}`} style={{
          padding: '12px 16px',
          borderRadius: '8px',
          marginBottom: '16px',
          background: isSuccess ? '#ecfdf5' : '#fef2f2',
          color: isSuccess ? '#065f46' : '#991b1b',
          border: `1px solid ${isSuccess ? '#a7f3d0' : '#fecaca'}`
        }}>
          {message}
        </p>
      )}

      <section className="panel" style={{ marginBottom: '24px' }}>
        <div className="panel-head">
          <div>
            <h2>Generate Invoice</h2>
            <p>Generate client invoices from fulfilled, dispensed prescription orders.</p>
          </div>
        </div>

        <form onSubmit={generate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>Select Dispensed Order</label>
            <select
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              value={orderId}
              onChange={e => setOrderId(e.target.value)}
              required
            >
              <option value="">-- Select fulfilled order --</option>
              {dispensedOrders.map(o => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber || `#ORD-${String(o.id).padStart(4,'0')}`} {o.orderType === 'PRESCRIPTION' ? '📋 Rx' : '💊 OTC'} — {o.customerName || o.customerUsername || 'Patient #' + o.id}
                </option>
              ))}
            </select>
            {dispensedOrders.length === 0 && (
              <small style={{ color: '#d97706', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                ⚠ No unbilled dispensed orders available. Orders must be in DISPENSED status before billing.
              </small>
            )}
          </div>

          {selectedOrder && (
            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '10px',
              padding: '16px',
              margin: '6px 0'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>
                <div>
                  <strong style={{ color: '#0f172a', fontSize: '14px' }}>
                    {selectedOrder.customerName || selectedOrder.customerUsername}
                  </strong>
                  <span style={{ color: '#64748b', fontSize: '12px', marginLeft: '8px' }}>
                    {selectedOrder.orderNumber}
                  </span>
                </div>
                <span style={{
                  display: 'inline-block', padding: '2px 8px', borderRadius: '9999px',
                  fontSize: '11px', fontWeight: '700', background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0'
                }}>
                  Live Calculation
                </span>
              </div>

              {/* Items breakdown table */}
              <div style={{ overflowX: 'auto', marginBottom: '14px' }}>
                <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9', color: '#64748b', textAlign: 'left' }}>
                      <th style={{ padding: '6px 8px' }}>Item</th>
                      <th style={{ padding: '6px 8px', textAlign: 'right' }}>Unit Price</th>
                      <th style={{ padding: '6px 8px', textAlign: 'center' }}>Qty</th>
                      <th style={{ padding: '6px 8px', textAlign: 'right' }}>Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedOrder.items || []).map((it, idx) => (
                      <tr key={it.id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '6px 8px', fontWeight: '600' }}>{it.medicineName}</td>
                        <td style={{ padding: '6px 8px', textAlign: 'right' }}>${Number(it.unitPrice || 0).toFixed(2)}</td>
                        <td style={{ padding: '6px 8px', textAlign: 'center' }}>{it.quantity}</td>
                        <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: '700' }}>${Number(it.subtotal || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Discount</label>
                    <div style={{ display: 'inline-flex', background: '#e2e8f0', borderRadius: '4px', padding: '2px', gap: '2px' }}>
                      <button
                        type="button"
                        onClick={() => setDiscountType('AMOUNT')}
                        style={{
                          border: 'none', background: discountType === 'AMOUNT' ? '#fff' : 'transparent',
                          padding: '2px 8px', fontSize: '11px', fontWeight: '700', borderRadius: '3px', cursor: 'pointer',
                          color: discountType === 'AMOUNT' ? 'var(--primary)' : '#64748b'
                        }}
                      >
                        $ Fixed
                      </button>
                      <button
                        type="button"
                        onClick={() => setDiscountType('PERCENTAGE')}
                        style={{
                          border: 'none', background: discountType === 'PERCENTAGE' ? '#fff' : 'transparent',
                          padding: '2px 8px', fontSize: '11px', fontWeight: '700', borderRadius: '3px', cursor: 'pointer',
                          color: discountType === 'PERCENTAGE' ? 'var(--primary)' : '#64748b'
                        }}
                      >
                        % Percent
                      </button>
                    </div>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    style={{ width: '100%', padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    value={discount}
                    onChange={e => setDiscount(e.target.value)}
                  />
                  <div style={{ display: 'flex', gap: '4px', marginTop: '4px', flexWrap: 'wrap' }}>
                    {[0, 5, 10, 15, 20].map(pct => (
                      <button
                        type="button"
                        key={pct}
                        onClick={() => applyDiscountPreset(pct)}
                        style={{
                          background: '#fff', border: '1px solid #cbd5e1', padding: '2px 6px',
                          fontSize: '10px', fontWeight: '600', borderRadius: '4px', cursor: 'pointer'
                        }}
                      >
                        {pct === 0 ? '0%' : `${pct}%`}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#475569', marginBottom: '4px' }}>
                    Tax Rate (0.05 = 5%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    style={{ width: '100%', padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                    value={taxRate}
                    onChange={e => setTaxRate(e.target.value)}
                  />
                  <div style={{ display: 'flex', gap: '4px', marginTop: '4px', flexWrap: 'wrap' }}>
                    {[0, 0.05, 0.08].map(r => (
                      <button
                        type="button"
                        key={r}
                        onClick={() => applyTaxPreset(r)}
                        style={{
                          background: '#fff', border: '1px solid #cbd5e1', padding: '2px 6px',
                          fontSize: '10px', fontWeight: '600', borderRadius: '4px', cursor: 'pointer'
                        }}
                      >
                        {r === 0 ? '0% Tax' : `${(r * 100).toFixed(0)}% Tax`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Summary Breakdown */}
              <div style={{ background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', padding: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px', color: '#64748b' }}>
                  <span>Items Subtotal:</span>
                  <strong style={{ color: '#0f172a' }}>${itemsSubtotal.toFixed(2)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px', color: '#64748b' }}>
                  <span>Discount Applied:</span>
                  <span style={{ color: '#dc2626', fontWeight: '600' }}>
                    -${computedDiscount.toFixed(2)} {discountType === 'PERCENTAGE' ? `(${rawDiscountNum}%)` : ''}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px', color: '#64748b' }}>
                  <span>Taxable Base:</span>
                  <span>${taxableBase.toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px', color: '#64748b' }}>
                  <span>Calculated Tax:</span>
                  <span>+${computedTax.toFixed(2)} ({(currentTaxRate * 100).toFixed(0)}%)</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: '700', borderTop: '1px dashed #cbd5e1', paddingTop: '8px', color: '#0f172a' }}>
                  <span>Total Payable:</span>
                  <span style={{ color: 'var(--primary)' }}>${computedTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Quick Cash Tendered & Change Due */}
              <div style={{ marginTop: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569' }}>Cash Tendered / Amount Received</label>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button type="button" onClick={() => handleTenderQuick('exact')} style={{ background: '#f0fdfa', border: '1px solid #99f6e4', color: '#0f766e', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>Exact</button>
                    <button type="button" onClick={() => handleTenderQuick(10)} style={{ background: '#f0fdfa', border: '1px solid #99f6e4', color: '#0f766e', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>$10</button>
                    <button type="button" onClick={() => handleTenderQuick(20)} style={{ background: '#f0fdfa', border: '1px solid #99f6e4', color: '#0f766e', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>$20</button>
                    <button type="button" onClick={() => handleTenderQuick(50)} style={{ background: '#f0fdfa', border: '1px solid #99f6e4', color: '#0f766e', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>$50</button>
                    <button type="button" onClick={() => handleTenderQuick(100)} style={{ background: '#f0fdfa', border: '1px solid #99f6e4', color: '#0f766e', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}>$100</button>
                  </div>
                </div>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder={computedTotal.toFixed(2)}
                  value={tenderAmount}
                  onChange={e => setTenderAmount(e.target.value)}
                  style={{ width: '100%', padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', fontWeight: '700' }}
                />

                {tenderAmount && (
                  <div style={{
                    marginTop: '8px',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontWeight: '700',
                    fontSize: '13px',
                    background: paidNum >= computedTotal ? '#ecfdf5' : '#fffbeb',
                    border: `1px solid ${paidNum >= computedTotal ? '#a7f3d0' : '#fde68a'}`,
                    color: paidNum >= computedTotal ? '#065f46' : '#92400e'
                  }}>
                    <span>{paidNum >= computedTotal ? '💰 Change Due:' : '⏳ Remaining Balance:'}</span>
                    <span style={{ fontSize: '15px' }}>
                      ${paidNum >= computedTotal ? changeDue.toFixed(2) : balanceDue.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <button type="submit" disabled={!dispensedOrders.length && !orderId}>
              Calculate & Generate Bill
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Invoicing Ledger</h2>
            <p>Track customer payments, open balances, and print receipt records.</p>
          </div>
          <span className="count-pill">{invoices.length} invoices</span>
        </div>

        <div className="record-list">
          {invoices.map(invoice => {
            const isPaid = invoice.status === 'PAID'
            const total = Number(invoice.total) || 0
            const paid = Number(invoice.amountPaid) || 0
            const balance = Math.max(0, total - paid)

            return (
              <article className="record" key={invoice.id}>
                <div>
                  <span className="record-id">INV-{String(invoice.id).padStart(4, '0')}</span>
                  <h3>Order #{invoice.order?.id} — {invoice.customer?.fullName || invoice.customer?.username || 'Patient'}</h3>
                  <p>
                    Total: <strong>${total.toFixed(2)}</strong> · Paid: <span style={{ color: 'var(--success)', fontWeight: '600' }}>${paid.toFixed(2)}</span>
                    {balance > 0 && <span style={{ color: '#ef4444', marginLeft: '8px' }}>Balance: ${balance.toFixed(2)}</span>}
                  </p>
                </div>

                <div className="record-actions">
                  <Status value={invoice.status} />
                  {!isPaid && (
                    <button className="button-small" onClick={() => openPayModal(invoice)}>
                      💳 Pay ${balance.toFixed(2)}
                    </button>
                  )}
                  <a
                    className="button-small"
                    style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #e2e8f0' }}
                    href={`/api/billing/invoices/${invoice.id}/receipt`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    🖨 Receipt
                  </a>
                </div>
              </article>
            )
          })}
          {!invoices.length && <div className="empty">No invoices generated yet. Select a dispensed order above to bill.</div>}
        </div>
      </section>

      {/* Payment Modal */}
      {payInvoice && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20
        }}>
          <div style={{
            background: '#fff', borderRadius: '16px', maxWidth: '480px', width: '100%', padding: '24px',
            boxShadow: '0 25px 50px -12px rgba(15,23,42,0.25)'
          }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '8px', color: '#0f172a' }}>
              Record Payment &bull; INV-{String(payInvoice.id).padStart(4, '0')}
            </h3>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>
              Customer: <strong>{payInvoice.customer?.fullName || payInvoice.customer?.username}</strong> &bull; 
              Total: <strong>${Number(payInvoice.total).toFixed(2)}</strong> &bull; 
              Balance: <strong style={{ color: '#ef4444' }}>${(Number(payInvoice.total) - Number(payInvoice.amountPaid)).toFixed(2)}</strong>
            </p>

            <form onSubmit={submitPayment} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>Payment Amount ($)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  style={{ width: '100%', padding: '10px 12px', fontSize: '16px', fontWeight: '700', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  value={payAmount}
                  onChange={e => setPayAmount(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>Payment Method</label>
                <select
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  value={payMethod}
                  onChange={e => setPayMethod(e.target.value)}
                  required
                >
                  <option value="CASH">Cash</option>
                  <option value="CARD">Credit / Debit Card</option>
                  <option value="TRANSFER">Bank Transfer</option>
                  <option value="MOBILE">Mobile Payment</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>Reference / Note (Optional)</label>
                <input
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  value={payRef}
                  onChange={e => setPayRef(e.target.value)}
                  placeholder="e.g. POS-4910 or Cash at Counter"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
                <button type="button" className="button-ghost" onClick={() => setPayInvoice(null)}>
                  Cancel
                </button>
                <button type="submit" disabled={isProcessing}>
                  {isProcessing ? 'Processing...' : 'Confirm Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  )
}

