import { useEffect, useState } from 'react'
import { ensureSession, supabase } from './lib/supabase'
import { CASO, lanzarCorrida, useCorrida, useReproduccion } from './lib/useCorrida'
import type { Legajo, ResultadoReal } from './lib/types'
import { Sala } from './components/Sala'
import { Transcripcion } from './components/Transcripcion'
import { Lote } from './components/Lote'

type Vista = 'sala' | 'lote'
const VELOCIDAD = { normal: 1500, rapida: 380 } as const

export default function App() {
  const [listo, setListo] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [legajo, setLegajo] = useState<Legajo | null>(null)
  const [real, setReal] = useState<ResultadoReal | null>(null)
  const [vista, setVista] = useState<Vista>('sala')
  const [corridaId, setCorridaId] = useState<string | null>(() => localStorage.getItem('replica.corrida2'))
  const [vel, setVel] = useState<keyof typeof VELOCIDAD>('normal')
  const [iniciando, setIniciando] = useState(false)
  const [verLegajo, setVerLegajo] = useState(false)

  useEffect(() => {
    ensureSession()
      .then(async () => {
        setListo(true)
        const [{ data }, { data: r }] = await Promise.all([
          supabase.from('casos').select('titulo, legajo').eq('id', CASO).single(),
          supabase.from('resultados_reales').select('resultado_real').eq('caso_id', CASO).maybeSingle(),
        ])
        if (data) setLegajo(data.legajo as Legajo)
        if (r) setReal(r.resultado_real as ResultadoReal)
      })
      .catch((e) => setErr(String(e.message ?? e)))
  }, [])

  const { mensajes, corrida } = useCorrida(listo ? corridaId : null)
  const rep = useReproduccion(mensajes.length, VELOCIDAD[vel], corridaId)

  async function iniciar() {
    setIniciando(true)
    setErr(null)
    const id = crypto.randomUUID()
    localStorage.setItem('replica.corrida2', id)
    setCorridaId(id)
    setVista('sala')
    try { await lanzarCorrida(id, Math.floor(Math.random() * 64)) } catch (e: any) { setErr(e.message ?? String(e)) }
    setIniciando(false)
  }

  function abrir(id: string) {
    localStorage.setItem('replica.corrida2', id)
    setCorridaId(id)
    setVista('sala')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const enCurso = corrida?.estado === 'en_curso' || corrida?.estado === 'pendiente'
  const visibles = mensajes.slice(0, rep.cursor)
  const esControl = corrida?.variante?.control

  return (
    <div className="shell">
      <header className="top">
        <div className="brand">
          <span className="mark" aria-hidden>R</span>
          <span className="name">Réplica</span>
          <nav className="tabs" aria-label="Vistas">
            <button className={vista === 'sala' ? 'on' : ''} onClick={() => setVista('sala')}>La sala</button>
            <button className={vista === 'lote' ? 'on' : ''} onClick={() => setVista('lote')}>Veinte juicios</button>
          </nav>
        </div>
        <p className="disclaimer"><span className="pin" aria-hidden />Es un ensayo con supuestos, no una predicción.</p>
      </header>

      <main className="page">
        <section className="hero">
          <div className="hero-txt">
            <h1 className="display">Dos abogados con estrategia secreta. Tres jueces. Un árbitro que <span className="tachon">no perdona</span> una cita inventada.</h1>
            <p className="lead">Agentes de IA litigan un accidente de trabajo contra una ART. El árbitro es código: tacha toda cita que no esté en el expediente y calcula el monto. Repetimos el juicio veinte veces, lo comparamos con jueces que no escucharon a nadie, y con lo que pasó de verdad.</p>
          </div>
          <aside className="expediente">
            <div className="exp-top">
              <span className="sello">Anonimizado</span>
              <span className="muted small">{legajo?.fuero.split('(')[0].trim() ?? 'Cargando expediente…'}</span>
            </div>
            <h3>{legajo?.caratula ?? '—'}</h3>
            {legajo && (
              <dl className="cifras">
                <div><dt>Reclama la actora</dt><dd className="tnum">{legajo.pretensiones.actora.incapacidad_reclamada_pct}%</dd></div>
                <div><dt>Alta de la ART <span className="cita">H7</span></dt><dd className="tnum">0%</dd></div>
                <div><dt>Pericia oficial <span className="cita">P3</span></dt><dd className="pendiente">pendiente</dd></div>
              </dl>
            )}
            <div className="exp-pie">
              <span className="muted small tnum">{legajo ? `${legajo.partes.actora.rol.toLowerCase()} · ${legajo.datos_para_formula.edad} años · ${legajo.hechos.length} hechos · ${legajo.pruebas.length} pruebas` : ''}</span>
              <button className="link" onClick={() => setVerLegajo((v) => !v)} disabled={!legajo}>{verLegajo ? 'Cerrar' : 'Leer el expediente'}</button>
            </div>
          </aside>
        </section>

        {verLegajo && legajo && (
          <section className="legajo">
            <div>
              <h4>Hechos</h4>
              <ul>{legajo.hechos.map((h) => (
                <li key={h.id}>
                  <span className="cita">{h.id}</span> {h.texto}
                  <small>{h.fuente} · afirma: {h.afirma}{h.controvertido ? ' · controvertido' : ''}</small>
                </li>
              ))}</ul>
            </div>
            <div>
              <h4>Prueba</h4>
              <ul>{legajo.pruebas.map((p) => <li key={p.id}><span className="cita">{p.id}</span> <b>{p.tipo}.</b> {p.texto}</li>)}</ul>
              <h4>Lo que pide cada parte</h4>
              <ul>
                <li><b>Actora:</b> {legajo.pretensiones.actora.incapacidad_reclamada_pct}% de incapacidad{legajo.pretensiones.actora.incluye_dano_psicologico ? ', con daño psicológico' : ''}. {legajo.pretensiones.actora.otros.join(' ')}</li>
                <li><b>ART:</b> {legajo.pretensiones.demandada.pide} {legajo.pretensiones.demandada.defensas.join(' ')}</li>
              </ul>
              <p className="muted small">{legajo.aviso} Las estrategias de cada abogado no se muestran: viven en una tabla que el navegador no puede leer, y cada abogado sólo ve la suya.</p>
            </div>
          </section>
        )}

        {err && <p className="error" role="alert">{err}</p>}

        {vista === 'sala' ? (
          <section className="sala-wrap">
            <div className="sala-bar">
              <div className="sala-estado">
                <span className={`badge est-${corrida?.estado ?? 'none'}`}>{corrida ? { pendiente: 'En cola', en_curso: 'En sesión', terminada: 'Sentencia', error: 'Error' }[corrida.estado] : 'Sala vacía'}</span>
                {esControl && <span className="badge control">Control · sin abogados</span>}
                {corrida && <span className="muted small tnum">#{corrida.id.slice(0, 6)} · {mensajes.length} intervenciones · {corrida.tachadas} tachadas</span>}
              </div>
              <div className="controles">
                <div className="seg" role="group" aria-label="Velocidad">
                  <button className={vel === 'normal' ? 'on' : ''} onClick={() => setVel('normal')}>1×</button>
                  <button className={vel === 'rapida' ? 'on' : ''} onClick={() => setVel('rapida')}>4×</button>
                </div>
                <button className="btn" onClick={rep.reiniciar} disabled={!mensajes.length}>Reproducir</button>
                <button className="btn" onClick={() => rep.setPausa(!rep.pausa)} disabled={!mensajes.length}>{rep.pausa ? 'Seguir' : 'Pausa'}</button>
                <button className="btn primario" onClick={iniciar} disabled={!listo || iniciando || enCurso}>{iniciando || enCurso ? 'En sesión…' : 'Abrir audiencia'}</button>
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
          <Lote legajo={legajo} real={real} onAbrir={abrir} seleccion={corridaId} />
        )}

        <section className="como">
          <div>
            <h4>Qué decide un modelo</h4>
            <p>Cada abogado escribe su alegato y su réplica. Cada juez vota por partes: incapacidad física, descuento por condición previa, daño psíquico, ponderación, o rechazo formal. Todos los prompts se pueden leer en las actas.</p>
          </div>
          <div>
            <h4>Qué decide el código</h4>
            <p>El árbitro tacha citas que no existen, suma las partes de cada voto, toma la mediana de los tres y aplica la fórmula: 53 × ingreso base × (65 / edad) × % × 1,2. Ningún agente calcula montos.</p>
          </div>
          <div>
            <h4>Por qué no es "lo que dice el prompt"</h4>
            <p>El grupo de control vota sin escuchar a nadie: lo que cambia entre control y litigio es efecto de los alegatos. Y el resultado real queda tapado hasta el final, para comparar sin hacer trampa.</p>
          </div>
        </section>
      </main>
      <footer className="pie">
        <span>Réplica · Supabase Builder Day</span>
        <span>Caso ficticio construido a partir de un expediente anonimizado. Fórmula de demostración, sin intereses ni actualización.</span>
      </footer>
    </div>
  )
}
