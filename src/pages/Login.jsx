import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { presetPersonas } from '../lib/demoDb'
import { ROLES } from '../lib/roles'

const ROLE_LABEL = {
  staff: 'Staff',
  intern: 'Intern',
  volunteer: 'Volunteer',
  spv: 'SPV',
  manager: 'Manager',
  direktur: 'Direktur',
  hr: 'HR',
}

export default function Login() {
  const { session, masuk, masukSebagai } = useAuth()
  const [nama, setNama] = useState('')
  const [role, setRole] = useState('staff')

  if (session) {
    return <Navigate to="/absen" replace />
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!nama.trim()) return
    masuk(nama, role)
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Coba Demo</h1>
        <p className="muted" style={{ marginTop: '-0.5rem' }}>
          Mode uji coba tanpa database. Isi nama & pilih role bebas, tidak perlu email.
        </p>
        <label>
          Nama
          <input
            type="text"
            required
            placeholder="Nama apa saja"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
          />
        </label>
        <label>
          Role
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">Masuk</button>

        <p className="auth-switch">atau coba langsung sebagai:</p>
        <div className="btn-row" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
          {presetPersonas().map((p) => (
            <button
              key={p.id}
              type="button"
              className="btn-link"
              style={{ color: '#2563eb' }}
              onClick={() => masukSebagai(p.id)}
            >
              {ROLE_LABEL[p.role]}
            </button>
          ))}
        </div>
      </form>
    </div>
  )
}
