import { useEffect, useState } from 'react'
import { ensureSession, supabase } from './lib/supabase'

export default function App() {
  const [userId, setUserId] = useState<string | null>(null)
  const [casos, setCasos] = useState<number | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    ensureSession()
      .then(async (s) => {
        setUserId(s.user.id)
        const { count } = await supabase.from('casos').select('*', { count: 'exact', head: true })
        setCasos(count ?? 0)
      })
      .catch((e) => setErr(String(e.message ?? e)))
  }, [])

  return (
    <div className="shell">
      <header className="top">
        <div className="brand">
          <span className="mark">R</span>
          <span className="name">Réplica</span>
        </div>
        <p className="disclaimer">Es un ensayo con supuestos, no una predicción.</p>
      </header>
      <main className="page">
        <h1 className="display">Un tribunal simulado, <em>veinte veces.</em></h1>
        <p className="muted">
          Sesión anónima: <code>{userId ? userId.slice(0, 8) : '…'}</code> · casos cargados: {casos ?? '…'}
        </p>
        {err && <p className="error">{err}</p>}
      </main>
    </div>
  )
}
