import { tanggalWIB } from './waktu'

const LS_KEY = 'demo_pwa_hris_v1'
const LS_CURRENT_USER = 'demo_pwa_hris_current_user'

const PRESET_PERSONAS = [
  { id: 'demo-intern', nama: 'Intan (Intern)', role: 'intern', atasan_level1_id: null, atasan_level2_id: null },
  { id: 'demo-volunteer', nama: 'Vino (Volunteer)', role: 'volunteer', atasan_level1_id: null, atasan_level2_id: null },
  { id: 'demo-staff', nama: 'Sari (Staff)', role: 'staff', atasan_level1_id: 'demo-spv', atasan_level2_id: 'demo-manager' },
  { id: 'demo-hr', nama: 'Hana (HR)', role: 'hr', atasan_level1_id: 'demo-spv', atasan_level2_id: 'demo-manager' },
  { id: 'demo-spv', nama: 'Budi (SPV)', role: 'spv', atasan_level1_id: 'demo-manager', atasan_level2_id: null },
  { id: 'demo-manager', nama: 'Manda (Manager)', role: 'manager', atasan_level1_id: 'demo-direktur', atasan_level2_id: null },
  { id: 'demo-direktur', nama: 'Dirga (Direktur)', role: 'direktur', atasan_level1_id: null, atasan_level2_id: null },
]

// Approver mapping mengikuti skema approval yang sama dengan RLS/trigger di
// supabase/migrations/0001_init.sql - dipertahankan sama persis di sini
// supaya demo (tanpa database) tetap merepresentasikan alur asli.
function atasanUntukRole(role) {
  switch (role) {
    case 'staff':
    case 'hr':
      return { atasan_level1_id: 'demo-spv', atasan_level2_id: 'demo-manager' }
    case 'spv':
      return { atasan_level1_id: 'demo-manager', atasan_level2_id: null }
    case 'manager':
      return { atasan_level1_id: 'demo-direktur', atasan_level2_id: null }
    default:
      return { atasan_level1_id: null, atasan_level2_id: null }
  }
}

function seed() {
  const db = { users: PRESET_PERSONAS, absensi: [], pengajuan: [] }
  save(db)
  return db
}

function load() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return seed()
    const db = JSON.parse(raw)
    if (!db.users || !db.absensi || !db.pengajuan) return seed()
    return db
  } catch {
    return seed()
  }
}

function save(db) {
  localStorage.setItem(LS_KEY, JSON.stringify(db))
}

function uid(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`
}

export function presetPersonas() {
  return PRESET_PERSONAS
}

export function findOrCreateUser(nama, role) {
  const db = load()
  const namaTrim = nama.trim()
  let user = db.users.find(
    (u) => u.nama.toLowerCase() === namaTrim.toLowerCase() && u.role === role
  )
  if (!user) {
    user = { id: uid('custom'), nama: namaTrim, role, ...atasanUntukRole(role) }
    db.users.push(user)
    save(db)
  }
  return user
}

export function getUser(userId) {
  const db = load()
  return db.users.find((u) => u.id === userId) ?? null
}

export function listUsers() {
  return load().users
}

export function getCurrentUserId() {
  return localStorage.getItem(LS_CURRENT_USER)
}

export function setCurrentUserId(userId) {
  localStorage.setItem(LS_CURRENT_USER, userId)
}

export function clearCurrentUser() {
  localStorage.removeItem(LS_CURRENT_USER)
}

export function resetDemoData() {
  localStorage.removeItem(LS_KEY)
  localStorage.removeItem(LS_CURRENT_USER)
  seed()
}

// ---------------------------------------------------------------------------
// Absensi
// ---------------------------------------------------------------------------
export function getAbsensiHariIni(userId) {
  const db = load()
  const tgl = tanggalWIB()
  return db.absensi.find((a) => a.user_id === userId && a.tanggal === tgl) ?? null
}

export function listRiwayatAbsensi(userId) {
  const db = load()
  return db.absensi
    .filter((a) => a.user_id === userId)
    .sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1))
    .slice(0, 30)
}

export function absenMasuk(userId) {
  const db = load()
  const tgl = tanggalWIB()
  if (db.absensi.some((a) => a.user_id === userId && a.tanggal === tgl)) {
    throw new Error('Anda sudah absen masuk hari ini.')
  }
  const row = { id: uid('absensi'), user_id: userId, tanggal: tgl, jam_masuk: new Date().toISOString(), jam_keluar: null }
  db.absensi.push(row)
  save(db)
  return row
}

export function absenKeluar(userId) {
  const db = load()
  const tgl = tanggalWIB()
  const row = db.absensi.find((a) => a.user_id === userId && a.tanggal === tgl)
  if (!row) throw new Error('Anda belum absen masuk hari ini.')
  if (row.jam_keluar) throw new Error('Anda sudah absen keluar hari ini.')
  row.jam_keluar = new Date().toISOString()
  save(db)
  return row
}

// ---------------------------------------------------------------------------
// Pengajuan (mirror alur approval trigger Postgres)
// ---------------------------------------------------------------------------
export function ajukanPengajuan(userId, { jenis, tanggal_mulai, tanggal_selesai, jam_lembur, alasan }) {
  const db = load()
  const pemohon = db.users.find((u) => u.id === userId)
  if (!pemohon) throw new Error('User tidak ditemukan.')
  if (pemohon.role === 'intern' || pemohon.role === 'volunteer') {
    throw new Error(`Role ${pemohon.role} tidak berhak mengajukan cuti/lembur.`)
  }

  const row = {
    id: uid('pengajuan'),
    user_id: userId,
    jenis,
    tanggal_mulai,
    tanggal_selesai,
    jam_lembur: jenis === 'lembur' ? Number(jam_lembur) : null,
    alasan,
    created_at: new Date().toISOString(),
    approver1_status: 'pending',
    approver2_status: 'pending',
  }

  if (pemohon.role === 'direktur') {
    row.approver1_id = null
    row.approver2_id = null
    row.status = 'approved'
    row.approver1_status = 'approved'
    row.approver2_status = 'approved'
  } else if (pemohon.role === 'staff' || pemohon.role === 'hr') {
    row.approver1_id = pemohon.atasan_level1_id
    row.approver2_id = pemohon.atasan_level2_id
    row.status = 'pending_approval1'
  } else {
    row.approver1_id = pemohon.atasan_level1_id
    row.approver2_id = null
    row.status = 'pending_approval1'
  }

  db.pengajuan.push(row)
  save(db)
  return row
}

export function listRiwayatPengajuan(userId) {
  const db = load()
  return db.pengajuan
    .filter((p) => p.user_id === userId)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
}

export function listApprovalUntuk(userId) {
  const db = load()
  return db.pengajuan
    .filter(
      (p) =>
        (p.status === 'pending_approval1' && p.approver1_id === userId) ||
        (p.status === 'pending_approval2' && p.approver2_id === userId)
    )
    .sort((a, b) => (a.created_at > b.created_at ? 1 : -1))
    .map((p) => ({ ...p, pemohon: db.users.find((u) => u.id === p.user_id) ?? null }))
}

export function putuskanPengajuan(pengajuanId, approverId, keputusan) {
  const db = load()
  const row = db.pengajuan.find((p) => p.id === pengajuanId)
  if (!row) throw new Error('Pengajuan tidak ditemukan.')

  if (row.status === 'pending_approval1' && row.approver1_id === approverId) {
    row.approver1_status = keputusan
    if (keputusan === 'rejected') row.status = 'rejected'
    else row.status = row.approver2_id ? 'pending_approval2' : 'approved'
  } else if (row.status === 'pending_approval2' && row.approver2_id === approverId) {
    row.approver2_status = keputusan
    row.status = keputusan === 'rejected' ? 'rejected' : 'approved'
  } else {
    throw new Error('Anda tidak berhak mengubah pengajuan ini pada status saat ini.')
  }

  save(db)
  return row
}
