import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, XCircle, Eye, Search, AlertCircle } from 'lucide-react'
import api from '../api/axiosConfig'
import Layout, { Status } from '../components/Layout'

export default function Prescriptions() {
  const [prescriptions, setPrescriptions] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [query, setQuery] = useState('')
  const [form, setForm] = useState({ doctorName: '', notes: '' })
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)

  // Rejection reason modal state (strictly enforces non-empty rejection reason)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [submittingAction, setSubmittingAction] = useState(false)

  const notify = (msg, err = false) => {
    setMessage(msg)
    setIsError(err)
    setTimeout(() => setMessage(''), 4500)
  }

  const load = useCallback(async () => {
    try {
      const params = {}
      if (statusFilter) params.status = statusFilter
      if (query.trim()) params.query = query.trim()
      const res = await api.get('/prescriptions', { params })
      setPrescriptions(Array.isArray(res.data) ? res.data : [])
    } catch (error) {
      notify(error.response?.data?.message || error.response?.data?.error || 'Sign in as Pharmacist or Admin to view prescription queue.', true)
    }
  }, [statusFilter, query])

  useEffect(() => {
    load()
  }, [load])

  const submit = async (event) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    try {
      await api.post('/prescriptions', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      notify('Prescription uploaded successfully for clinical review.')
      setForm({ doctorName: '', notes: '' })
      event.currentTarget.reset()
      load()
    } catch (error) {
      notify(error.response?.data?.message || error.response?.data?.error || 'Upload failed.', true)
    }
  }

  const verifyPrescription = async (id) => {
    if (submittingAction) return
    setSubmittingAction(true)
    try {
      await api.put(`/prescriptions/${id}/verify`, {})
      notify(`Prescription RX-${String(id).padStart(4, '0')} verified and approved.`)
      load()
    } catch (error) {
      notify(error.response?.data?.message || error.response?.data?.error || 'Verification failed.', true)
    } finally {
      setSubmittingAction(false)
    }
  }

  const confirmReject = async (e) => {
    e.preventDefault()
    if (!rejectTarget) return
    const trimmed = rejectReason.trim()
    if (trimmed.length < 5) {
      notify('Please provide a clear clinical rejection reason (at least 5 characters).', true)
      return
    }
    setSubmittingAction(true)
    try {
      await api.put(`/prescriptions/${rejectTarget.id}/reject`, { reason: trimmed })
      notify(`Prescription RX-${String(rejectTarget.id).padStart(4, '0')} rejected with clinical reason recorded.`)
      setRejectTarget(null)
      setRejectReason('')
      load()
    } catch (error) {
      notify(error.response?.data?.message || error.response?.data?.error || 'Rejection failed.', true)
    } finally {
      setSubmittingAction(false)
    }
  }

  return (
    <Layout title="Clinical Prescriptions" kicker="VERIFICATION QUEUE">
      {message && (
        <div
          className={`mb-5 p-3.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 ${
            isError
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <div className="split-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Upload Prescription</h2>
              <p>Attach medical script for clinical verification.</p>
            </div>
          </div>

          <form className="stack-form" onSubmit={submit}>
            <label>
              Prescribing Physician
              <input
                name="doctorName"
                placeholder="e.g. Dr. Arthur Conan, MD"
                value={form.doctorName}
                onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
                required
              />
            </label>

            <label>
              Dosage &amp; Clinical Notes
              <textarea
                name="notes"
                placeholder="Take with food..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </label>

            <label>
              Document / Image Scan (JPG, PNG, PDF)
              <input name="file" type="file" accept=".jpg,.jpeg,.png,.pdf" style={{ padding: '8px' }} />
            </label>

            <button type="submit">Upload Script</button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Review Queue</h2>
              <p>Pharmacist clinical decision ledger. Rejected scripts remain blocked from checkout.</p>
            </div>
            <span className="count-pill">{prescriptions.length} records</span>
          </div>

          {/* Search & Status Filters */}
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search patient, doctor, or ID..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E5ECF4] text-xs focus:outline-none focus:border-[#35ADFA]"
              />
            </div>
            {['', 'PENDING', 'VERIFIED', 'REJECTED'].map((st) => (
              <button
                key={st || 'ALL'}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#35ADFA] text-white border-[#35ADFA]'
                    : 'bg-white text-slate-600 border-[#E5ECF4] hover:border-[#35ADFA] hover:text-[#1D96E8]'
                }`}
              >
                {st || 'All'}
              </button>
            ))}
          </div>

          <div className="record-list">
            {prescriptions.map((item) => (
              <article className="record" key={item.id}>
                <div className="min-w-0">
                  <span className="record-id">RX-{String(item.id).padStart(4, '0')}</span>
                  <h3>{item.patient?.fullName || item.patientName || `Patient #${item.id}`}</h3>
                  <p>
                    {item.doctorName || 'Doctor not specified'} &middot;{' '}
                    {item.fileName || 'No attachment'}
                  </p>
                  {item.rejectionReason && (
                    <p className="mt-1.5 text-xs font-semibold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                      Rejection Reason: {item.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="record-actions">
                  <Status value={item.status} />
                  {item.fileName && (
                    <a
                      href={`/api/prescriptions/${item.id}/file`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>File</span>
                    </a>
                  )}
                  {item.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        disabled={submittingAction}
                        className="button-small inline-flex items-center gap-1"
                        onClick={() => verifyPrescription(item.id)}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Verify</span>
                      </button>
                      <button
                        type="button"
                        disabled={submittingAction}
                        className="button-small danger inline-flex items-center gap-1"
                        onClick={() => {
                          setRejectTarget(item)
                          setRejectReason('')
                        }}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
            {!prescriptions.length && <div className="empty">No prescriptions in queue.</div>}
          </div>
        </section>
      </div>

      {/* Rejection Reason Modal */}
      {rejectTarget && (
        <div
          onClick={() => setRejectTarget(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={confirmReject}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Reject Prescription RX-{String(rejectTarget.id).padStart(4, '0')}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                A clinical rejection reason is required. Rejected prescriptions cannot be used to create or pay for orders.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Rejection Reason *
              </label>
              <textarea
                rows={3}
                required
                minLength={5}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Illegible physician signature, expired script date, or missing dosage strength."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingAction}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                {submittingAction ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  )
}
