import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './SelesaiPAPIpage.css'

const NAMA_GRUP = {
  'Work Direction': 'Arah kerja',
  Leadership: 'Kepemimpinan',
  Activity: 'Aktivitas',
  'Social Nature': 'Hubungan sosial',
  'Work Style': 'Gaya kerja',
  Temperament: 'Temperamen',
  Followership: 'Kepatuhan',
}

const NAMA_SKALA = {
  N: 'Kebutuhan menyelesaikan tugas',
  G: 'Peran pekerja keras',
  A: 'Kebutuhan berprestasi',
  L: 'Peran kepemimpinan',
  P: 'Kebutuhan mengatur orang lain',
  I: 'Kemudahan mengambil keputusan',
  T: 'Tempo kerja',
  V: 'Tipe energik',
  O: 'Kebutuhan kedekatan dan kasih sayang',
  B: 'Kebutuhan menjadi bagian kelompok',
  S: 'Keluasan pergaulan sosial',
  X: 'Kebutuhan diperhatikan',
  C: 'Tipe terorganisir',
  D: 'Minat pada detail',
  R: 'Tipe teoretis',
  Z: 'Kebutuhan akan perubahan',
  E: 'Ketahanan emosi',
  K: 'Kebutuhan bersikap tegas',
  F: 'Kebutuhan mendukung otoritas',
  W: 'Kebutuhan aturan dan pengawasan',
}

// Rentang skor yang dibutuhkan jabatan: kode skala -> [min, max] (inklusif).
// D dan K di bawah hanya contoh dari desain. ISI skala lain sesuai profil
// jabatan dari psikolog. Skala yang belum diisi tampil "Belum diatur" dan
// tidak dihitung sebagai "perlu perhatian".
const RENTANG_JABATAN = {
  D: [4, 7],
  K: [4, 6],
  // contoh: N: [5, 9],
}

const KATEGORI = [
  { label: 'Rendah', dari: 0, sampai: 2 },
  { label: 'Sedang', dari: 3, sampai: 6 },
  { label: 'Tinggi', dari: 7, sampai: 9 },
]
const ANGKA = Array.from({ length: 10 }, (_, i) => i)

const kelasSel = (n) =>
  KATEGORI.find((k) => n >= k.dari && n <= k.sampai).label.toLowerCase()

function evaluasi(code, score) {
  const r = RENTANG_JABATAN[code]
  if (!r) return { status: 'belum', selisih: 0 }
  if (score < r[0]) return { status: 'bawah', selisih: score - r[0] }
  if (score > r[1]) return { status: 'atas', selisih: score - r[1] }
  return { status: 'sesuai', selisih: 0 }
}

function teksStatus(status, selisih) {
  if (status === 'bawah') return `↓ Di bawah (−${Math.abs(selisih)})`
  if (status === 'atas') return `↑ Di atas (+${selisih})`
  if (status === 'sesuai') return '✓ Sesuai'
  return 'Belum diatur'
}

function HeaderSkala() {
  return (
    <div className="papires-row papires-header">
      <div />
      <div>
        <div className="papires-kategori">
          {KATEGORI.map((k) => (
            <span key={k.label} style={{ gridColumn: `${k.dari + 1} / ${k.sampai + 2}` }}>
              {k.label}
            </span>
          ))}
        </div>
        <div className="papires-angka">
          {ANGKA.map((n) => (
            <span key={n}>{n}</span>
          ))}
        </div>
      </div>
      <div />
    </div>
  )
}

function BarisSkala({ item }) {
  const rentang = RENTANG_JABATAN[item.code]
  const perhatian = item.status === 'bawah' || item.status === 'atas'

  return (
    <div className="papires-row papires-item">
      <div className="papires-name">
        <span className="papires-code">{item.code}</span>
        <span>{NAMA_SKALA[item.code] || item.name}</span>
      </div>

      <div className="papires-track">
        {ANGKA.map((n) => (
          <div key={n} className={`papires-cell ${kelasSel(n)}`} />
        ))}
        {rentang && (
          <div
            className="papires-range"
            style={{
              left: `${rentang[0] * 10}%`,
              width: `${(rentang[1] - rentang[0] + 1) * 10}%`,
            }}
          />
        )}
        <span
          className={`papires-marker ${perhatian ? 'warn' : ''}`}
          style={{ left: `${item.score * 10 + 5}%` }}
        >
          {item.score}
        </span>
      </div>

      <div className={`papires-status ${item.status}`}>
        {teksStatus(item.status, item.selisih)}
      </div>
    </div>
  )
}

function SelesaiPAPIpage() {
  const [scores, setScores] = useState(null)
  const [filter, setFilter] = useState('perlu')
  const [modeCetak, setModeCetak] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const saved = localStorage.getItem('papiScores')
    if (saved) setScores(JSON.parse(saved))
  }, [])
useEffect(() => {
  if (!modeCetak) return
  const judulAsal = document.title
  document.title = 'Hasil-PAPI-Kostick' // jadi nama file PDF yang disarankan
  const selesai = () => {
    document.title = judulAsal
    setModeCetak(false)
  }
  window.addEventListener('afterprint', selesai)
  const timer = setTimeout(() => window.print(), 150)
  return () => {
    clearTimeout(timer)
    document.title = judulAsal
    window.removeEventListener('afterprint', selesai)
  }
}, [modeCetak])

  const evaluated = useMemo(
    () => (scores ? scores.map((s) => ({ ...s, ...evaluasi(s.code, s.score) })) : []),
    [scores]
  )

  if (!scores) {
    return (
      <div className="papires-container">
        <div className="papires-card papires-empty">
          <p>Belum ada hasil test PAPI yang tersimpan.</p>
          <button className="papires-button" onClick={() => navigate('/SoalPAPI')}>
            Kembali ke Halaman Test
          </button>
        </div>
      </div>
    )
  }

  const perluPerhatian = evaluated.filter((s) => s.status === 'bawah' || s.status === 'atas')
  const jumlahDiatur = evaluated.filter((s) => s.status !== 'belum').length
  const tampil = filter === 'semua' || modeCetak ? evaluated : perluPerhatian

  const grouped = tampil.reduce((acc, item) => {
    if (!acc[item.group]) acc[item.group] = []
    acc[item.group].push(item)
    return acc
  }, {})

  return (
    <div className="papires-container">
      <div className="papires-card">
        <div className="papires-top">
          <div>
            <h1 className="papires-title">PAPI Kostick: gaya kerja dan kepribadian</h1>
            <p className="papires-subtitle">{evaluated.length} skala, skor 0 sampai 9.</p>
            <p className="papires-print-meta">
              Dicetak pada{' '}
              {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          <div className="papires-filter papires-noprint">
              <button
                className={`papires-pill ${filter === 'semua' ? 'aktif' : ''}`}
                onClick={() => setFilter('semua')}
              >
                Semua skala ({evaluated.length})
              </button>
              <button
                className={`papires-pill ${filter === 'perlu' ? 'aktif' : ''}`}
                onClick={() => setFilter('perlu')}
              >
                Perlu perhatian ({perluPerhatian.length})
              </button>
              <button className="papires-pill papires-pdf" onClick={() => setModeCetak(true)}>
                ↓ Unduh PDF
              </button>
            </div>
        </div>

        <div className="papires-legend">
          <span><i className="papires-dot" /> Skor kandidat</span>
          <span><i className="papires-dot warn" /> Di luar rentang</span>
          <span><i className="papires-line-sample" /> Rentang yang dibutuhkan jabatan</span>
        </div>

        {jumlahDiatur < evaluated.length && (
          <p className="papires-info">
            Rentang jabatan baru diatur untuk {jumlahDiatur} dari {evaluated.length} skala.
          </p>
        )}

        {tampil.length === 0 ? (
          <p className="papires-none">
            Tidak ada skala yang perlu diperhatikan
            {jumlahDiatur < evaluated.length ? ' (dari skala yang rentangnya sudah diatur)' : ''}.
          </p>
        ) : (
          <div className="papires-scroll">
            <div className="papires-table">
              <HeaderSkala />
              {Object.entries(grouped).map(([grup, items]) => (
                <div key={grup} className="papires-group">
                  <h2 className="papires-group-title">{NAMA_GRUP[grup] || grup}</h2>
                  {items.map((item) => (
                    <BarisSkala key={item.code} item={item} />
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        <button className="papires-button papires-noprint" onClick={() => navigate('/Dashboard')}>
          Kembali ke Dashboard
        </button>
      </div>
    </div>
  )
}

export default SelesaiPAPIpage