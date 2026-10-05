import { useCallback, useEffect, useState } from 'react'
import api from '../api/axiosConfig'
import Layout, { Status } from '../components/Layout'

export default function Inventory() {
  const [medicines, setMedicines] = useState([])
  const [query, setQuery] = useState('')
  const [filterLowStockOnly, setFilterLowStockOnly] = useState(false)
  const [message, setMessage] = useState('')
  const [isSuccess, setIsSuccess] = useState(true)

  // Modals state
  const [stockModalMed, setStockModalMed] = useState(null)
  const [stockQuantity, setStockQuantity] = useState(0)
  const [stockBatches, setStockBatches] = useState([])
  const [selectedBatchId, setSelectedBatchId] = useState('')
  const [stockReason, setStockReason] = useState('')
  const [isLoadingBatches, setIsLoadingBatches] = useState(false)
  const [editModalMed, setEditModalMed] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', sku: '', stockQuantity: 0, minimumStock: 0, unitPrice: 0 })
  const [deleteModalMed, setDeleteModalMed] = useState(null)
  const [viewModalMed, setViewModalMed] = useState(null)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const [viewDetailsError, setViewDetailsError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const showToast = (msg, success = true) => {
    setMessage(msg)
    setIsSuccess(success)
    setTimeout(() => setMessage(''), 4000)
  }

  const load = useCallback(async () => {
    try {
      const res = await api.get('/inventory', { params: { query } })
      setMedicines(res.data)
    } catch (error) {
      showToast(error.response?.data?.message || 'Sign in to view inventory.', false)
    }
  }, [query])

  useEffect(() => { load() }, [load])

  const openViewDetailsModal = async (med) => {
    setIsLoadingDetails(true)
    setViewDetailsError('')
    setViewModalMed({ ...med, batches: [] })
    try {
      const res = await api.get(`/pharmacist/medicines/${med.id}`)
      setViewModalMed(res.data)
    } catch (err) {
      if (err.response?.status === 403) {
        setViewDetailsError('Access restricted: Only authorized pharmacists can view medicine details.')
      } else {
        setViewDetailsError(err.response?.data?.message || 'Failed to load medicine details from database.')
      }
    } finally {
      setIsLoadingDetails(false)
    }
  }

  const openStockModal = async (med) => {
    setStockModalMed(med)
    setStockQuantity(med.stockQuantity)
    setStockBatches([])
    setSelectedBatchId('')
    setStockReason('Manual stock update')
    setIsLoadingBatches(true)
    try {
      const res = await api.get(`/pharmacist/medicines/${med.id}/batches`)
      const batches = res.data || []
      setStockBatches(batches)
      if (batches.length > 0) {
        setSelectedBatchId(String(batches[0].id))
        setStockQuantity(batches[0].quantity)
      }
    } catch {
      setStockBatches([])
    } finally {
      setIsLoadingBatches(false)
    }
  }

  const handleBatchSelectChange = (batchIdStr) => {
    setSelectedBatchId(batchIdStr)
    if (!batchIdStr) {
      setStockQuantity(stockModalMed?.stockQuantity || 0)
    } else {
      const b = stockBatches.find(item => String(item.id) === String(batchIdStr))
      if (b) {
        setStockQuantity(b.quantity)
      }
    }
  }

  const handleStockUpdate = async (e) => {
    e.preventDefault()
    if (!stockModalMed) return
    const qtyNum = Number(stockQuantity)
    if (isNaN(qtyNum) || qtyNum < 0) {
      showToast('Quantity cannot be negative.', false)
      return
    }
    setIsSaving(true)
    try {
      const payload = {
        batchId: selectedBatchId ? Number(selectedBatchId) : null,
        quantity: qtyNum,
        reason: stockReason.trim() || 'Inventory adjustment'
      }
      const res = await api.put(`/pharmacist/medicines/${stockModalMed.id}/stock`, payload)
      showToast(res.data?.message || `Stock quantity updated to ${qtyNum} units.`, true)
      setStockModalMed(null)
      load()
    } catch (err) {
      if (err.response?.status === 403) {
        showToast('Access restricted: Only authorized pharmacists can update stock quantities.', false)
      } else {
        showToast(err.response?.data?.message || 'Failed to update stock.', false)
      }
    } finally {
      setIsSaving(false)
    }
  }

  const openEditModal = (med) => {
    setEditModalMed(med)
    setEditForm({
      name: med.name,
      sku: med.sku,
      stockQuantity: med.stockQuantity,
      minimumStock: med.minimumStock,
      unitPrice: med.unitPrice,
    })
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    if (!editModalMed) return
    setIsSaving(true)
    try {
      await api.put(`/inventory/${editModalMed.id}`, {
        name: editForm.name.trim(),
        sku: editForm.sku.trim(),
        stockQuantity: Number(editForm.stockQuantity),
        minimumStock: Number(editForm.minimumStock),
        unitPrice: Number(editForm.unitPrice),
      })
      showToast(`Medication ${editForm.name} updated successfully.`, true)
      setEditModalMed(null)
      load()
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update medication.', false)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteMedicine = async () => {
    if (!deleteModalMed) return
    setIsSaving(true)
    try {
      await api.delete(`/inventory/${deleteModalMed.id}`)
      showToast(`${deleteModalMed.name} was removed from inventory.`, true)
      setDeleteModalMed(null)
      load()
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete medication.', false)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Layout title="Live Inventory & Stock" kicker="STOCK MANAGEMENT">
      <section className="toolbar" style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
        <input
          style={{ flex: '1', minWidth: '260px' }}
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="Search medication name or SKU..."
        />
        <button onClick={load}>Search</button>
        <button className="button-ghost" onClick={() => { setQuery(''); setFilterLowStockOnly(false); load(); }}>Reset</button>
        <button
          type="button"
          className={filterLowStockOnly ? 'button' : 'button-ghost'}
          style={filterLowStockOnly ? { background: '#d97706', borderColor: '#d97706', color: '#fff' } : {}}
          onClick={() => setFilterLowStockOnly(!filterLowStockOnly)}
        >
          {filterLowStockOnly ? 'Showing Low Stock Only' : '⚠ Filter Low Stock'}
        </button>
      </section>

      {/* Low-Stock Shortage Alert Banner (US20) */}
      {medicines.some(m => m.stockQuantity <= m.minimumStock) && (
        <div style={{
          background: '#fffbeb', border: '1px solid #fde68a', borderLeft: '4px solid #f59e0b',
          borderRadius: '8px', padding: '12px 18px', marginBottom: '20px', display: 'flex',
          justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px'
        }}>
          <div>
            <strong style={{ color: '#92400e', fontSize: '14px' }}>
              ⚠ Low-Stock Alert: {medicines.filter(m => m.stockQuantity <= m.minimumStock).length} medication(s) at or below reorder threshold.
            </strong>
            <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#b45309' }}>
              Available non-expired quantity has reached the low-stock level.
            </p>
          </div>
          <button
            type="button"
            className="button-ghost"
            style={{ fontSize: '12px', borderColor: '#f59e0b', color: '#92400e' }}
            onClick={() => setFilterLowStockOnly(!filterLowStockOnly)}
          >
            {filterLowStockOnly ? 'Show All Medications' : 'Show Low-Stock Only'}
          </button>
        </div>
      )}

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

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Pharmaceutical Ledger</h2>
            <p>Live stock levels, SKU identifiers, and threshold indicators.</p>
          </div>
          <span className="count-pill">{medicines.length} items</span>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Photo</th>
                <th>Medicine Name</th>
                <th>SKU</th>
                <th>Stock Quantity</th>
                <th>Min. Reorder Point</th>
                <th>Stock Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {medicines.filter(m => !filterLowStockOnly || m.stockQuantity <= m.minimumStock).map(medicine => {
                const isOutOfStock = medicine.stockQuantity <= 0
                const isLow = !isOutOfStock && medicine.stockQuantity <= medicine.minimumStock
                const stockStatus = isOutOfStock ? 'OUT OF STOCK' : (isLow ? 'LOW STOCK' : 'IN STOCK')
                const qtyColor = isOutOfStock ? 'var(--danger)' : (isLow ? 'var(--warning)' : 'var(--success)')
                return (
                  <tr key={medicine.id}>
                    <td>
                      <img
                        src={medicine.imageUrl || '/images/medicines/generic-medicine.png'}
                        alt={medicine.name}
                        style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 8, border: '1px solid #e2e8f0' }}
                      />
                    </td>
                    <td>
                      <strong style={{ color: '#0f172a', fontWeight: '700' }}>{medicine.name}</strong>
                      <small style={{ color: '#64748b', fontSize: '13px' }}>${Number(medicine.unitPrice).toFixed(2)}</small>
                    </td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: '#64748b' }}>{medicine.sku}</span>
                    </td>
                    <td>
                      <strong style={{ fontSize: '16px', color: qtyColor }}>
                        {medicine.stockQuantity}
                      </strong>
                    </td>
                    <td>{medicine.minimumStock} units</td>
                    <td>
                      <Status value={stockStatus} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '8px' }}>
                        <button
                          className="button-ghost"
                          style={{ padding: '6px 10px', fontSize: '12px', color: 'var(--primary)' }}
                          onClick={() => openViewDetailsModal(medicine)}
                        >
                          View Details
                        </button>
                        <button
                          style={{ padding: '6px 10px', fontSize: '12px' }}
                          onClick={() => openStockModal(medicine)}
                        >
                          Adjust Stock
                        </button>
                        <button
                          className="button-ghost"
                          style={{ padding: '6px 10px', fontSize: '12px' }}
                          onClick={() => openEditModal(medicine)}
                        >
                          Edit
                        </button>
                        <button
                          style={{ padding: '6px 10px', fontSize: '12px', background: '#dc2626', color: '#fff', borderColor: '#dc2626' }}
                          onClick={() => setDeleteModalMed(medicine)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!medicines.length && <div className="empty">No medications found matching your query.</div>}
        </div>
      </section>

      {/* Adjust Stock Modal */}
      {stockModalMed && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20
        }}>
          <div style={{
            background: '#fff', borderRadius: '16px', maxWidth: '500px', width: '100%', padding: '24px',
            boxShadow: '0 25px 50px -12px rgba(15,23,42,0.25)'
          }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '14px', color: '#0f172a' }}>
              Update Stock Quantity &bull; {stockModalMed.name}
            </h3>
            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>
              Total medicine stock: <strong>{stockModalMed.stockQuantity} units</strong> (SKU: {stockModalMed.sku})
            </p>

            <form onSubmit={handleStockUpdate}>
              {stockBatches.length > 0 ? (
                <div style={{ marginBottom: '16px' }}>
                  <label htmlFor="batch-select" style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                    Select Target Batch ({stockBatches.length} available)
                  </label>
                  <select
                    id="batch-select"
                    style={{ width: '100%', padding: '10px 12px', fontSize: '14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}
                    value={selectedBatchId}
                    onChange={e => handleBatchSelectChange(e.target.value)}
                  >
                    {stockBatches.map(b => (
                      <option key={b.id} value={b.id}>
                        Batch #{b.batchNumber} — Current: {b.quantity} units (Exp: {b.expiryDate})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '14px', background: '#f8fafc', padding: '8px 12px', borderRadius: '6px' }}>
                  {isLoadingBatches ? 'Loading batches...' : 'Direct medicine stock update (no separate batches).'}
                </p>
              )}

              <div style={{ marginBottom: '16px' }}>
                <label htmlFor="stock-qty-input" style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                  New Stock Quantity
                </label>
                <input
                  id="stock-qty-input"
                  type="number"
                  min="0"
                  style={{ width: '100%', padding: '10px 12px', fontSize: '16px', fontWeight: '700', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  value={stockQuantity}
                  onChange={e => setStockQuantity(Number(e.target.value))}
                  required
                />
                <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
                  {[5, 10, 25, 50, 100].map(amt => (
                    <button
                      key={amt}
                      type="button"
                      className="button-ghost"
                      style={{ padding: '4px 10px', fontSize: '12px', borderRadius: '20px' }}
                      onClick={() => setStockQuantity(q => Math.max(0, Number(q) + amt))}
                    >
                      +{amt}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label htmlFor="stock-reason-input" style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                  Reason for Adjustment <span style={{ fontWeight: 'normal', color: '#64748b' }}>(Optional)</span>
                </label>
                <input
                  id="stock-reason-input"
                  type="text"
                  placeholder="e.g. Physical inventory count, damaged stock, reconciliation"
                  style={{ width: '100%', padding: '8px 12px', fontSize: '14px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  value={stockReason}
                  onChange={e => setStockReason(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" className="button-ghost" onClick={() => setStockModalMed(null)}>
                  Cancel
                </button>
                <button type="submit" disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save Stock Quantity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Medication Modal */}
      {deleteModalMed && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20
        }}>
          <div style={{
            background: '#fff', borderRadius: '16px', maxWidth: '420px', width: '100%', padding: '24px',
            boxShadow: '0 25px 50px -12px rgba(15,23,42,0.25)'
          }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '12px', color: '#0f172a' }}>
              Delete stock item
            </h3>
            <p style={{ color: '#475569', marginBottom: '20px' }}>
              Are you sure you want to delete <strong>{deleteModalMed.name}</strong> from inventory? This action cannot be undone.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" className="button-ghost" onClick={() => setDeleteModalMed(null)}>
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteMedicine}
                disabled={isSaving}
                style={{ background: '#dc2626', borderColor: '#dc2626' }}
              >
                {isSaving ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Medication Modal */}
      {editModalMed && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20
        }}>
          <div style={{
            background: '#fff', borderRadius: '16px', maxWidth: '520px', width: '100%', padding: '24px',
            boxShadow: '0 25px 50px -12px rgba(15,23,42,0.25)'
          }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '16px', color: '#0f172a' }}>
              Edit Medication Details
            </h3>

            <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>Medication Name</label>
                <input
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  value={editForm.name}
                  onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>SKU Code</label>
                <input
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  value={editForm.sku}
                  onChange={e => setEditForm({ ...editForm, sku: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>Stock Quantity</label>
                  <input
                    type="number"
                    min="0"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    value={editForm.stockQuantity}
                    onChange={e => setEditForm({ ...editForm, stockQuantity: Number(e.target.value) })}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>Min. Reorder Threshold</label>
                  <input
                    type="number"
                    min="0"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    value={editForm.minimumStock}
                    onChange={e => setEditForm({ ...editForm, minimumStock: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>Unit Price ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  value={editForm.unitPrice}
                  onChange={e => setEditForm({ ...editForm, unitPrice: Number(e.target.value) })}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
                <button type="button" className="button-ghost" onClick={() => setEditModalMed(null)}>
                  Cancel
                </button>
                <button type="submit" disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* View Medicine Details Modal (US15) */}
      {viewModalMed && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20
        }}>
          <div style={{
            background: '#fff', borderRadius: '16px', maxWidth: '720px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '24px',
            boxShadow: '0 25px 50px -12px rgba(15,23,42,0.25)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                Medicine Details &amp; Batches
              </h3>
              <button
                type="button"
                className="button-ghost"
                style={{ padding: '4px 10px', fontSize: '16px', borderRadius: '50%' }}
                onClick={() => setViewModalMed(null)}
              >
                &times;
              </button>
            </div>

            {isLoadingDetails && (
              <p style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>Loading details from database...</p>
            )}

            {viewDetailsError && (
              <div style={{ padding: '12px 16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#991b1b', marginBottom: '16px' }}>
                {viewDetailsError}
              </div>
            )}

            {!isLoadingDetails && (
              <>
                <div style={{ display: 'flex', gap: '16px', background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
                  <img
                    src={viewModalMed.imageUrl || '/images/medicines/generic-medicine.png'}
                    alt={viewModalMed.name}
                    style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <h4 style={{ fontSize: '18px', fontWeight: '700', color: '#0f172a' }}>{viewModalMed.name}</h4>
                        <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                          <span className="count-pill">{viewModalMed.categoryName || (viewModalMed.category ? viewModalMed.category.name : 'Uncategorized')}</span>
                          <span className="count-pill">{viewModalMed.prescriptionRequired ? 'Rx Required' : 'OTC'}</span>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>Unit Price</span>
                        <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--primary)' }}>
                          ${Number(viewModalMed.price || viewModalMed.unitPrice || 0).toFixed(2)}
                        </div>
                      </div>
                    </div>
                    {viewModalMed.description && (
                      <p style={{ fontSize: '13px', color: '#64748b', marginTop: '8px', borderTop: '1px dashed #cbd5e1', paddingTop: '6px' }}>
                        {viewModalMed.description}
                      </p>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '16px' }}>
                  <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <small style={{ color: '#64748b' }}>SKU Code</small>
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: '600' }}>{viewModalMed.sku}</div>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <small style={{ color: '#64748b' }}>Stock</small>
                    <div style={{ fontWeight: '700', color: viewModalMed.stockQuantity > 0 ? 'var(--success)' : 'var(--danger)' }}>
                      {viewModalMed.availableStock ?? viewModalMed.stockQuantity} units
                    </div>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <small style={{ color: '#64748b' }}>Min Threshold</small>
                    <div style={{ fontWeight: '600' }}>{viewModalMed.minimumStock} units</div>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <small style={{ color: '#64748b' }}>Expiry Date</small>
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: '600', color: 'var(--primary)' }}>
                      {viewModalMed.expiryDate || 'N/A'}
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: '16px' }}>
                  <h4 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '8px' }}>
                    Stock Batches (MySQL) ({viewModalMed.batches ? viewModalMed.batches.length : 0})
                  </h4>
                  {(!viewModalMed.batches || viewModalMed.batches.length === 0) ? (
                    <p style={{ fontSize: '13px', color: '#64748b', fontStyle: 'italic', padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
                      No stock batches recorded for this medicine in MySQL.
                    </p>
                  ) : (
                    <div className="table-wrap" style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                      <table>
                        <thead>
                          <tr>
                            <th>Batch #</th>
                            <th>Quantity</th>
                            <th>Expiry</th>
                            <th>Supplier</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {viewModalMed.batches.map(b => (
                            <tr key={b.id || b.batchNumber}>
                              <td><strong style={{ fontFamily: 'var(--font-mono)' }}>{b.batchNumber}</strong></td>
                              <td>{b.quantity} / {b.initialQuantity}</td>
                              <td style={{ fontFamily: 'var(--font-mono)' }}>{b.expiryDate}</td>
                              <td>{b.supplier || 'N/A'}</td>
                              <td>
                                <Status value={b.active && b.quantity > 0 ? 'IN STOCK' : 'OUT OF STOCK'} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button type="button" className="button-ghost" onClick={() => setViewModalMed(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}

