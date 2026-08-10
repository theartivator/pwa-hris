import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { bisaMengajukan, bisaApprove } from '../lib/roles'
import { listUsers } from '../lib/demoDb'

export default function Layout() {
  const { profile, role, signOut, masukSebagai } = useAuth()

  return (
    <div className="app-shell">
      <div style={{ background: '#fef3c7', color: '#92400e', textAlign: 'center', padding: '0.4rem', fontSize: '0.85rem' }}>
        Mode Demo - data tersimpan di browser ini saja, tidak ada database sungguhan.
      </div>
      <header className="app-header">
        <div className="app-header-title">Absensi</div>
        <nav className="app-nav">
          <NavLink to="/absen" className={({ isActive }) => (isActive ? 'active' : '')}>
            Absen
          </NavLink>
          {bisaMengajukan(role) && (
            <NavLink to="/pengajuan" className={({ isActive }) => (isActive ? 'active' : '')}>
              Pengajuan
            </NavLink>
          )}
          {bisaApprove(role) && (
            <NavLink to="/approval" className={({ isActive }) => (isActive ? 'active' : '')}>
              Approval
            </NavLink>
          )}
        </nav>
        <div className="app-user">
          <span>
            {profile?.nama ?? '...'} <em>({role ?? '-'})</em>
          </span>
          <select
            value={profile?.id ?? ''}
            onChange={(e) => masukSebagai(e.target.value)}
            title="Ganti akun demo (untuk uji alur approval lintas role)"
            style={{ fontSize: '0.8rem' }}
          >
            {listUsers().map((u) => (
              <option key={u.id} value={u.id}>
                {u.nama} ({u.role})
              </option>
            ))}
          </select>
          <button onClick={signOut} className="btn-link">
            Keluar
          </button>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}
