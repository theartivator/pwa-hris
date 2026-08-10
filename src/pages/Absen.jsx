import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { tanggalWIB, formatTanggalWIB, formatJamWIB } from '../lib/waktu'
import { getAbsensiHariIni, listRiwayatAbsensi, absenMasuk, absenKeluar } from '../lib/demoDb'

export default function Absen() {
  const { user } = useAuth()
  const [today, setToday] = useState(null)
  const [riwayat, setRiwayat] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    setToday(getAbsensiHariIni(user.id))
    setRiwayat(listRiwayatAbsensi(user.id))
  }, [user.id])

  useEffect(() => {
    load()
  }, [load])

  function handleMasuk() {
    setBusy(true)
    setError('')
    try {
      absenMasuk(user.id)
      load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  function handleKeluar() {
    setBusy(true)
    setError('')
    try {
      absenKeluar(user.id)
      load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <h1>Absen</h1>
      <div className="card">
        <p className="muted">{formatTanggalWIB(tanggalWIB())}</p>
        <div className="absen-status">
          <div>
            <span className="label">Masuk</span>
            <span className="value">{formatJamWIB(today?.jam_masuk)}</span>
          </div>
          <div>
            <span className="label">Keluar</span>
            <span className="value">{formatJamWIB(today?.jam_keluar)}</span>
          </div>
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="btn-row">
          <button onClick={handleMasuk} disabled={busy || !!today}>
            Absen Masuk
          </button>
          <button onClick={handleKeluar} disabled={busy || !today || !!today?.jam_keluar}>
            Absen Keluar
          </button>
        </div>
      </div>

      <h2>Riwayat Absen</h2>
      <div className="card">
        {riwayat.length === 0 ? (
          <p className="muted">Belum ada riwayat absen.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Masuk</th>
                <th>Keluar</th>
              </tr>
            </thead>
            <tbody>
              {riwayat.map((row) => (
                <tr key={row.id}>
                  <td>{formatTanggalWIB(row.tanggal)}</td>
                  <td>{formatJamWIB(row.jam_masuk)}</td>
                  <td>{formatJamWIB(row.jam_keluar)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
