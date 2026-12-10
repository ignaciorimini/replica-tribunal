import { useEffect, useState } from 'react'
import { ensureSession, supabase } from './lib/supabase'
import { lanzarCorrida, useCorrida, useReproduccion } from './lib/useCorrida'
import type { Legajo } from './lib/types'
import { Sala } from './components/Sala'
import { Transcripcion } from './components/Transcripcion'
import { Lote } from './components/Lote'

type Vista = 'sala' | 'lote'
const VELOCIDAD = { normal: 1500, rapida: 380 } as const

export default function App() {
  const [listo, setListo] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [legajo, setLegajo] = useState<Legajo | null>(null)
  const [titulo, setTitulo] = useState('')
  const [vista, setVista] = useState<Vista>('sala')
  const [corridaId, setCorridaId] = useState<string | null>(() => localStorage.getItem('replica.corrida'))
  const [vel, setVel] = useState<keyof typeof VELOCIDAD>('normal')
  const [iniciando, setIniciando] = useState(false)
  const [verLegajo, setVerLegajo] = useState(false)

  useEffect(() => {
    ensureSession()
      .then(async () => {
        setListo(true)
        const { data } = await supabase.from('casos').select('titulo, legajo').eq('id', 'caso-demo-1').single()
        if (data) { setLegajo(data.legajo as Legajo); setTitulo(data.titulo) }
      })
      .catch((e) => setErr(String(e.message ?? e)))
  }, [])

  const { mensajes, corrida } = useCorrida(listo ? corridaId : null)
  const rep = useReproduccion(mensajes.length, VELOCIDAD[vel], corridaId)

  async function iniciar() {
    setIniciando(true)
    setErr(null)
    const id = crypto.randomUUID()
    localStorage.setItem('replica.corrida', id)
    setCorridaId(id)
    setVista('sala')
    try { await lanzarCorrida(id, Math.floor(Math.random() * 64)) } catch (e: any) { setErr(e.message ?? String(e)) }
    setIniciando(false)
  }

  function abrir(id: string) {
    localStorage.setItem('replica.corrida', id)
    setCorridaId(id)
    setVista('sala')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const enCurso = corrida?.estado === 'en_curso' || corrida?.estado === 'pendiente'
  const visibles = mensajes.slice(0, rep.cursor)

  return (
    <div className="shell">
      <header className="top">
        <div className="brand">
          <span className="mark" aria-hidden>R</span>
          <span className="name">Réplica</span>
          <nav className="tabs" aria-label="Vistas">
            <button className={vista === 'sala' ? 'on' : ''} onClick={() => setVista('sala')}>Sala</button>
            <button className={vista === 'lote' ? 'on' : ''} onClick={() => setVista('lote')}>20 corridas</button>
          </nav>
        </div>
        <p className="disclaimer"><span className="pin" aria-hidden />Es un ensayo con supuestos, no una predicción.</p>
      </header>

      <main className="page">
        <section className="hero">
          <div className="hero-txt">
            <h1 className="display">Dos abogados con estrategia secreta, tres jueces y un árbitro que <span className="tachon">no perdona</span> una cita inventada.</h1>
            <p className="lead">Un tribunal simulado con agentes de IA litiga un accidente de trabajo ficticio contra una ART. El árbitro es código: tacha las citas sin respaldo en el legajo y calcula el monto. Repetido veinte veces, se ve dónde caen los veredictos.</p>
          </div>
          <aside className="caso">
            <span className="caso-tag">Legajo ficticio</span>
            <h3>{titulo || 'Cargando…'}</h3>
            {legajo && (
              <dl className="cifras">
                <div><dt>Reclama la actora</dt><dd className="tnum">{legajo.pretension.porcentaje_reclamado}%</dd></div>
                <div><dt>Comisión Médica <span className="cita">H4</span></dt><dd className="tnum">6%</dd></div>
                <div><dt>Perito oficial <span className="cita">P1</span></dt><dd className="tnum">14%</dd></div>
              </dl>
            )}
            <button className="link" onClick={() => setVerLegajo((v) => !v)} disabled={!legajo}>{verLegajo ? 'Ocultar legajo' : 'Leer el legajo completo'}</button>
          </aside>
        </section>

        {verLegajo && legajo && (
          <section className="legajo">
            <div>
              <h4>Hechos</h4>
              <ul>{legajo.hechos.map((h) => <li key={h.id}><span className="cita">{h.id}</span> {h.texto} <small>{h.fuente} · afirma: {h.afirma}</small></li>)}</ul>
            </div>
            <div>
              <h4>Pruebas</h4>
              <ul>{legajo.pruebas.map((p) => <li key={p.id}><span className="cita">{p.id}</span> <b>{p.tipo}.</b> {p.texto}</li>)}</ul>
              <h4>Defensas de la ART</h4>
              <ul>{legajo.defensas_art.map((d, i) => <li key={i}>{d}</li>)}</ul>
              <p className="muted small">{legajo.aviso} Las estrategias de cada abogado no se muestran: viven en una tabla que el navegador no puede leer.</p>
            </div>
          </section>
        )}

        {err && <p className="error" role="alert">{err}</p>}

        {vista === 'sala' ? (
          <section className="sala-wrap">
            <div className="sala-bar">
              <div className="sala-estado">
                <span className={`badge est-${corrida?.estado ?? 'none'}`}>{corrida ? { pendiente: 'En cola', en_curso: 'En vivo', terminada: 'Terminada', error: 'Error' }[corrida.estado] : 'Sin corrida'}</span>
                {corrida && <span className="muted small tnum">#{corrida.id.slice(0, 6)} · {mensajes.length} intervenciones · {corrida.tachadas} tachadas</span>}
              </div>
              <div className="controles">
                <div className="seg" role="group" aria-label="Velocidad">
                  <button className={vel === 'normal' ? 'on' : ''} onClick={() => setVel('normal')}>Normal</button>
                  <button className={vel === 'rapida' ? 'on' : ''} onClick={() => setVel('rapida')}>Rápida</button>
                </div>
                <button className="btn" onClick={rep.reiniciar} disabled={!mensajes.length}>Reproducir</button>
                <button className="btn" onClick={() => rep.setPausa(!rep.pausa)} disabled={!mensajes.length}>{rep.pausa ? 'Seguir' : 'Pausa'}</button>
                <button className="btn primario" onClick={iniciar} disabled={!listo || iniciando || enCurso}>{iniciando || enCurso ? 'Juicio en curso…' : 'Iniciar juicio'}</button>
              </div>
            </div>
            <div className="sala-grid">
              <Sala mensajes={mensajes} cursor={rep.cursor} legajo={legajo} />
              <aside className="panel">
                <h3 className="panel-t">Actas</h3>
                <Transcripcion mensajes={visibles} legajo={legajo} />
                {corrida?.estado === 'error' && <p className="error small">{corrida.error}</p>}
              </aside>
            </div>
          </section>
        ) : (
          <Lote legajo={legajo} onAbrir={abrir} seleccion={corridaId} />
        )}
      </main>
      <footer className="pie">
        <span>Réplica · Supabase Builder Day</span>
        <span>Caso, personas y empresas ficticios. Fórmula del monto: 53 × ingreso base × (65 / edad) × % × 1,2, sólo de demostración.</span>
      </footer>
    </div>
  )
}
