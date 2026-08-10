import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { bisaApprove, STATUS_LABEL } from '../lib/roles'
import RoleGuard from '../components/RoleGuard'
import { formatTanggalWIB } from '../lib/waktu'
import { listApprovalUntuk, putuskanPengajuan } from '../lib/demoDb'

export default function Approval() {
  const { user, role } = useAuth()
  const [items, setItems] = useState([])
  const [error, setError] = useState('')

  const load = useCallback(() => {
    setItems(listApprovalUntuk(user.id))
  }, [user.id])

  useEffect(() => {
    if (bisaApprove(role)) load()
  }, [load, role])

  function putuskan(row, keputusan) {
    setError('')
    try {
      putuskanPengajuan(row.id, user.id, keputusan)
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <RoleGuard allowed={bisaApprove(role)}>
      <div className="page">
        <h1>Approval Pengajuan</h1>
        <div className="card">
          {error && <p className="form-error">{error}</p>}
          {items.length === 0 ? (
            <p className="muted">Tidak ada pengajuan menunggu persetujuan Anda.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Pemohon</th>
                  <th>Jenis</th>
                  <th>Tanggal</th>
                  <th>Alasan</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.id}>
                    <td>
                      {row.pemohon?.nama} <span className="muted">({row.pemohon?.role})</span>
                    </td>
                    <td>
                      {row.jenis}
                      {row.jenis === 'lembur' ? ` (${row.jam_lembur} jam)` : ''}
                    </td>
                    <td>
                      {formatTanggalWIB(row.tanggal_mulai)} - {formatTanggalWIB(row.tanggal_selesai)}
                    </td>
                    <td>{row.alasan}</td>
                    <td>
                      <span className={`badge badge-${row.status}`}>{STATUS_LABEL[row.status]}</span>
                    </td>
                    <td className="btn-row">
                      <button onClick={() => putuskan(row, 'approved')}>Approve</button>
                      <button onClick={() => putuskan(row, 'rejected')} className="btn-danger">
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </RoleGuard>
  )
}
