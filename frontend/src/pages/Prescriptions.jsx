import { useEffect, useState } from 'react'
import api from '../api/axiosConfig'
import Layout, { Status } from '../components/Layout'

export default function Prescriptions() {
  const [prescriptions, setPrescriptions] = useState([])
  const [form, setForm] = useState({ patientId: '1', doctorName: '', notes: '' })
  const [message, setMessage] = useState('')

  const load = async () => {
    try {
      const res = await api.get('/prescriptions')
      setPrescriptions(res.data)
    } catch (error) {
      setMessage(error.response?.data?.error || 'Sign in to view prescriptions.')
    }
  }

  useEffect(() => { load() }, [])

  const submit = async event => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    try {
      await api.post('/prescriptions', data, { headers: { 'Content-Type': 'multipart/form-data' } })
      setMessage('Prescription uploaded successfully.')
      event.currentTarget.reset()
      load()
    } catch (error) {
      setMessage(error.response?.data?.error || 'Upload failed.')
    }
  }

  const review = async (id, action) => {
    try {
      await api.put(`/prescriptions/${id}/${action}`)
      setMessage(`Prescription ${action}d successfully.`)
      load()
    } catch (error) {
      setMessage(error.response?.data?.error || 'Review action failed.')
    }
  }

  return (
    <Layout title="Clinical Prescriptions" kicker="VERIFICATION QUEUE">
      {message && <p className="notice">{message}</p>}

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
              Patient User ID
              <input name="patientId" required value={form.patientId} onChange={e => setForm({ ...form, patientId: e.target.value })} />
            </label>

            <label>
              Prescribing Physician
              <input name="doctorName" placeholder="e.g. Dr. Arthur Conan, MD" value={form.doctorName} onChange={e => setForm({ ...form, doctorName: e.target.value })} required />
            </label>

            <label>
              Dosage & Clinical Notes
              <textarea name="notes" placeholder="Take with food..." value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </label>

            <label>
              Document / Image Scan
              <input name="file" type="file" style={{ padding: '8px' }} />
            </label>

            <button type="submit">Upload Script</button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Review Queue</h2>
              <p>Pharmacist clinical decision ledger.</p>
            </div>
            <span className="count-pill">{prescriptions.length} records</span>
          </div>

          <div className="record-list">
            {prescriptions.map(item => (
              <article className="record" key={item.id}>
                <div>
                  <span className="record-id">RX-{String(item.id).padStart(4, '0')}</span>
                  <h3>{item.patientName || 'Patient #' + item.id}</h3>
                  <p>{item.doctorName || 'Doctor not specified'} · {item.fileName || 'No attachment'}</p>
                </div>

                <div className="record-actions">
                  <Status value={item.status} />
                  {item.status === 'PENDING' && (
                    <>
                      <button className="button-small" onClick={() => review(item.id, 'verify')}>Verify</button>
                      <button className="button-small danger" onClick={() => review(item.id, 'reject')}>Reject</button>
                    </>
                  )}
                </div>
              </article>
            ))}
            {!prescriptions.length && <div className="empty">No prescriptions in queue.</div>}
          </div>
        </section>
      </div>
    </Layout>
  )
}
