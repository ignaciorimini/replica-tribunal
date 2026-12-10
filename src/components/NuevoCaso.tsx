import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import type { Legajo } from '../lib/types'

type Hecho = { texto: string; fuente: string; afirma: string; controvertido: boolean }
type Prueba = { tipo: string; texto: string }

const VACIO = {
  caratula: '', fuero: '', actoraNombre: '', actoraRol: '', demandada: '', edad: '', ibm: '', reclamo: '', psico: false,
  otrosActora: '', pideDemandada: 'Rechazo total de la demanda, con costas.', defensas: '', estrActora: '', estrArt: '',
  realPct: '', realTipo: '', realMonto: '',
}

// Caso de ejemplo, ficticio, para probar el formulario.
const EJEMPLO = {
  caratula: 'GÓMEZ, R. c/ ART EJEMPLO S.A. s/ ACCIDENTE IN ITINERE',
  fuero: 'Juzgado Laboral ficticio',
  actoraNombre: 'GÓMEZ, R.', actoraRol: 'Repartidor en moto', demandada: 'ART EJEMPLO S.A.',
  edad: '34', ibm: '720000', reclamo: '15', psico: false,
  otrosActora: 'Prestaciones de la Ley 24.557 más el 20% del art. 3 Ley 26.773.',
  pideDemandada: 'Rechazo total de la demanda, con costas.',
  defensas: 'El trayecto se desvió del habitual, por lo que no es in itinere.\nLa incapacidad es menor a la reclamada.',
  estrActora: 'Pedí 15%. El trayecto era el habitual entre trabajo y casa [H2]; la ART aceptó el siniestro y dio prestaciones [H3]. Apoyate en la radiografía [P1].',
  estrArt: 'Primero, que el desvío excluye el in itinere [H4]. En subsidio, como máximo 5%: la fractura consolidó sin secuelas según el alta [H3][P2].',
  realPct: '', realTipo: '', realMonto: '',
}
const HECHOS_EJEMPLO: Hecho[] = [
  { texto: 'El actor trabaja como repartidor en moto desde 2022, jornada de 8 horas.', fuente: 'Demanda', afirma: 'actora', controvertido: false },
  { texto: 'Al volver del trabajo por su recorrido habitual fue chocado por un auto y sufrió fractura de clavícula izquierda.', fuente: 'Demanda; denuncia policial', afirma: 'actora', controvertido: true },
  { texto: 'La ART aceptó el siniestro, lo trató y le dio el alta a los 75 días sin incapacidad.', fuente: 'Historia siniestral de la ART', afirma: 'documental', controvertido: false },
  { texto: 'La ART sostiene que el actor se desvió a hacer una compra personal antes del choque.', fuente: 'Contestación de demanda', afirma: 'demandada', controvertido: true },
]
const PRUEBAS_EJEMPLO: Prueba[] = [
  { tipo: 'documental', texto: 'Radiografía de clavícula con consolidación viciosa.' },
  { tipo: 'documental', texto: 'Historia siniestral y alta de la ART.' },
  { tipo: 'pericial médica', texto: 'Pericia médica oficial, sin resultado todavía.' },
]

export function NuevoCaso({ onListo, onCancelar }: { onListo: (id: string) => void; onCancelar: () => void }) {
  const [modo, setModo] = useState<'form' | 'json'>('form')
  const [f, setF] = useState(VACIO)
  const [hechos, setHechos] = useState<Hecho[]>([{ texto: '', fuente: '', afirma: 'actora', controvertido: true }])
  const [pruebas, setPruebas] = useState<Prueba[]>([{ tipo: 'documental', texto: '' }])
  const [json, setJson] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (k: keyof typeof VACIO) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const lineas = (t: string) => t.split('\n').map((s) => s.trim()).filter(Boolean)

  function ejemplo() {
    setF(EJEMPLO)
    setHechos(HECHOS_EJEMPLO)
    setPruebas(PRUEBAS_EJEMPLO)
  }

  function desdeFormulario() {
    const edad = Number(f.edad), ibm = Number(f.ibm), reclamo = Number(f.reclamo)
    if (!f.caratula.trim()) throw new Error('Falta la carátula.')
    if (!(edad > 15 && edad < 90)) throw new Error('La edad tiene que ser un número entre 16 y 89.')
    if (!(ibm > 0)) throw new Error('Falta el ingreso base mensual.')
    if (!(reclamo > 0 && reclamo <= 100)) throw new Error('El porcentaje reclamado tiene que estar entre 1 y 100.')
    const hs = hechos.filter((h) => h.texto.trim())
    const ps = pruebas.filter((p) => p.texto.trim())
    if (hs.length < 2) throw new Error('Cargá al menos dos hechos.')
    if (!f.estrActora.trim() || !f.estrArt.trim()) throw new Error('Faltan las estrategias de los dos abogados.')
    const legajo: Legajo = {
      aviso: 'Caso cargado por la persona usuaria. Si se basa en un expediente real, debe estar anonimizado.',
      caratula: f.caratula.trim(),
      fuero: f.fuero.trim() || 'Fuero laboral',
      partes: {
        actora: { nombre: f.actoraNombre.trim() || 'Actora', rol: f.actoraRol.trim() || 'Trabajador/a', edad_al_siniestro: edad },
        demandada: { nombre: f.demandada.trim() || 'ART', rol: 'Aseguradora de Riesgos del Trabajo' },
      },
      datos_para_formula: { ibm, edad },
      hechos: hs.map((h, i) => ({ id: `H${i + 1}`, texto: h.texto.trim(), fuente: h.fuente.trim() || 'Sin fuente', afirma: h.afirma, controvertido: h.controvertido })),
      pretensiones: {
        actora: { incapacidad_reclamada_pct: reclamo, incluye_dano_psicologico: f.psico, otros: lineas(f.otrosActora) },
        demandada: { pide: f.pideDemandada.trim(), defensas: lineas(f.defensas) },
      },
      pruebas: ps.map((p, i) => ({ id: `P${i + 1}`, tipo: p.tipo.trim() || 'documental', texto: p.texto.trim() })),
    } as Legajo
    const real = f.realPct ? { tipo: f.realTipo.trim() || 'resultado conocido', incapacidad_acordada_pct: Number(f.realPct), monto_acuerdo: f.realMonto ? Number(f.realMonto) : undefined } : null
    return { legajo, real, estrategias: { actora: f.estrActora.trim(), art: f.estrArt.trim() } }
  }

  function desdeJson() {
    let o: any
    try { o = JSON.parse(json) } catch { throw new Error('El JSON no es válido.') }
    const { resultado_real, estrategias, ...resto } = o
    if (resto.pruebas_ofrecidas && !resto.pruebas) { resto.pruebas = resto.pruebas_ofrecidas; delete resto.pruebas_ofrecidas }
    if (!resto.caratula || !Array.isArray(resto.hechos) || !Array.isArray(resto.pruebas)) throw new Error('El JSON necesita caratula, hechos y pruebas.')
    if (!resto.datos_para_formula?.ibm || !resto.datos_para_formula?.edad) throw new Error('El JSON necesita datos_para_formula con ibm y edad.')
    if (!estrategias?.actora || !estrategias?.art) throw new Error('El JSON necesita "estrategias": { "actora": "...", "art": "..." }.')
    const real = resultado_real && typeof resultado_real === 'object' ? resultado_real : null
    return { legajo: resto as Legajo, real, estrategias }
  }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    let datos
    try { datos = modo === 'form' ? desdeFormulario() : desdeJson() } catch (x: any) { setError(x.message); return }
    setGuardando(true)
    const { data, error } = await supabase.from('casos')
      .insert({ titulo: datos.legajo.caratula, legajo: datos.legajo, resultado_real: datos.real })
      .select('id').single()
    if (error || !data) { setError(error?.message ?? 'No se pudo guardar'); setGuardando(false); return }
    const { error: e2 } = await supabase.from('estrategias').insert([
      { caso_id: data.id, lado: 'actora', estrategia: datos.estrategias.actora },
      { caso_id: data.id, lado: 'art', estrategia: datos.estrategias.art },
    ])
    if (e2) { setError(e2.message); setGuardando(false); return }
    onListo(data.id)
  }

  return (
    <form className="nuevo" onSubmit={guardar}>
      <header className="casos-head">
        <div>
          <button type="button" className="link volver" onClick={onCancelar}>← Tus casos</button>
          <h1 className="h1">Nuevo caso</h1>
          <p className="muted">Los hechos y pruebas se numeran solos (H1, H2… P1, P2…): son las únicas citas que el árbitro acepta. Si partís de un expediente real, anonimizalo antes de cargarlo.</p>
        </div>
        <div className="controles">
          <div className="seg" role="tablist">
            <button type="button" className={modo === 'form' ? 'on' : ''} onClick={() => setModo('form')}>Formulario</button>
            <button type="button" className={modo === 'json' ? 'on' : ''} onClick={() => setModo('json')}>Pegar JSON</button>
          </div>
          {modo === 'form' && <button type="button" className="btn" onClick={ejemplo}>Cargar ejemplo</button>}
        </div>
      </header>

      {modo === 'json' ? (
        <section className="bloque">
          <h2>Legajo en JSON</h2>
          <p className="muted small">Mismo formato que el caso de demostración, con <code>estrategias.actora</code> y <code>estrategias.art</code>. Si incluís <code>resultado_real</code>, se guarda aparte y ningún agente lo lee.</p>
          <textarea className="json" value={json} onChange={(e) => setJson(e.target.value)} rows={18} spellCheck={false} placeholder='{ "caratula": "...", "fuero": "...", "datos_para_formula": { "ibm": 500000, "edad": 40 }, "hechos": [...], "pruebas": [...], "pretensiones": {...}, "estrategias": { "actora": "...", "art": "..." } }' />
        </section>
      ) : (
        <>
          <section className="bloque">
            <h2>Carátula y partes</h2>
            <div className="fila">
              <Campo label="Carátula" ancho><input value={f.caratula} onChange={set('caratula')} placeholder="APELLIDO, N. c/ ART S.A. s/ ACCIDENTE" /></Campo>
              <Campo label="Fuero / juzgado"><input value={f.fuero} onChange={set('fuero')} placeholder="Juzgado Laboral N.º…" /></Campo>
            </div>
            <div className="fila">
              <Campo label="Actora"><input value={f.actoraNombre} onChange={set('actoraNombre')} placeholder="APELLIDO, N." /></Campo>
              <Campo label="Tarea"><input value={f.actoraRol} onChange={set('actoraRol')} placeholder="Personal de limpieza" /></Campo>
              <Campo label="Demandada"><input value={f.demandada} onChange={set('demandada')} placeholder="ART S.A." /></Campo>
            </div>
          </section>

          <section className="bloque">
            <h2>Datos para la fórmula</h2>
            <p className="muted small">Los usa sólo el árbitro: 53 × ingreso base × (65 / edad) × % × 1,2.</p>
            <div className="fila">
              <Campo label="Edad al siniestro"><input inputMode="numeric" value={f.edad} onChange={set('edad')} placeholder="41" /></Campo>
              <Campo label="Ingreso base mensual ($)"><input inputMode="numeric" value={f.ibm} onChange={set('ibm')} placeholder="650000" /></Campo>
              <Campo label="% de incapacidad que reclama"><input inputMode="decimal" value={f.reclamo} onChange={set('reclamo')} placeholder="12" /></Campo>
              <label className="check"><input type="checkbox" checked={f.psico} onChange={(e) => setF((x) => ({ ...x, psico: e.target.checked }))} /> Incluye daño psicológico</label>
            </div>
          </section>

          <section className="bloque">
            <div className="bloque-head"><h2>Hechos</h2><button type="button" className="btn" onClick={() => setHechos((h) => [...h, { texto: '', fuente: '', afirma: 'actora', controvertido: true }])}>Agregar hecho</button></div>
            <ol className="lista">
              {hechos.map((h, i) => (
                <li key={i} className="item">
                  <span className="cita">H{i + 1}</span>
                  <div className="item-campos">
                    <textarea rows={2} value={h.texto} placeholder="Qué pasó" onChange={(e) => setHechos((xs) => xs.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)))} />
                    <div className="fila">
                      <input value={h.fuente} placeholder="Fuente (demanda, historia siniestral…)" onChange={(e) => setHechos((xs) => xs.map((x, j) => (j === i ? { ...x, fuente: e.target.value } : x)))} />
                      <select value={h.afirma} onChange={(e) => setHechos((xs) => xs.map((x, j) => (j === i ? { ...x, afirma: e.target.value } : x)))}>
                        <option value="actora">Lo afirma la actora</option>
                        <option value="demandada">Lo afirma la ART</option>
                        <option value="documental">Surge de documentos</option>
                      </select>
                      <label className="check"><input type="checkbox" checked={h.controvertido} onChange={(e) => setHechos((xs) => xs.map((x, j) => (j === i ? { ...x, controvertido: e.target.checked } : x)))} /> Controvertido</label>
                    </div>
                  </div>
                  <button type="button" className="quitar" aria-label={`Quitar H${i + 1}`} onClick={() => setHechos((xs) => xs.filter((_, j) => j !== i))} disabled={hechos.length === 1}>×</button>
                </li>
              ))}
            </ol>
          </section>

          <section className="bloque">
            <div className="bloque-head"><h2>Pruebas</h2><button type="button" className="btn" onClick={() => setPruebas((p) => [...p, { tipo: 'documental', texto: '' }])}>Agregar prueba</button></div>
            <ol className="lista">
              {pruebas.map((p, i) => (
                <li key={i} className="item">
                  <span className="cita">P{i + 1}</span>
                  <div className="item-campos fila">
                    <input className="corto" value={p.tipo} placeholder="Tipo" onChange={(e) => setPruebas((xs) => xs.map((x, j) => (j === i ? { ...x, tipo: e.target.value } : x)))} />
                    <input value={p.texto} placeholder="Qué es y qué muestra" onChange={(e) => setPruebas((xs) => xs.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)))} />
                  </div>
                  <button type="button" className="quitar" aria-label={`Quitar P${i + 1}`} onClick={() => setPruebas((xs) => xs.filter((_, j) => j !== i))} disabled={pruebas.length === 1}>×</button>
                </li>
              ))}
            </ol>
          </section>

          <section className="bloque">
            <h2>Lo que pide cada parte</h2>
            <div className="fila">
              <Campo label="Además pide la actora (una por línea)"><textarea rows={3} value={f.otrosActora} onChange={set('otrosActora')} /></Campo>
              <Campo label="Defensas de la ART (una por línea)"><textarea rows={3} value={f.defensas} onChange={set('defensas')} /></Campo>
            </div>
            <Campo label="La ART pide"><input value={f.pideDemandada} onChange={set('pideDemandada')} /></Campo>
          </section>

          <section className="bloque secreto">
            <h2>Estrategias secretas</h2>
            <p className="muted small">Se guardan en una tabla que el navegador no puede leer, ni siquiera vos. En cada juicio, cada abogado sólo ve la suya. Pueden citar [H#] y [P#].</p>
            <div className="fila">
              <Campo label="Abogado de la actora"><textarea rows={5} value={f.estrActora} onChange={set('estrActora')} placeholder="Qué pedir, en qué apoyarse, qué evitar…" /></Campo>
              <Campo label="Abogada de la ART"><textarea rows={5} value={f.estrArt} onChange={set('estrArt')} placeholder="Defensas, tope subsidiario…" /></Campo>
            </div>
          </section>

          <section className="bloque">
            <h2>Resultado real <span className="muted small">(opcional)</span></h2>
            <p className="muted small">Si el caso ya terminó, cargalo para compararlo. Ningún agente lo ve: queda tapado hasta que lo revelás.</p>
            <div className="fila">
              <Campo label="% de incapacidad final"><input inputMode="decimal" value={f.realPct} onChange={set('realPct')} placeholder="3.5" /></Campo>
              <Campo label="Cómo terminó"><input value={f.realTipo} onChange={set('realTipo')} placeholder="sentencia, acuerdo homologado…" /></Campo>
              <Campo label="Monto ($)"><input inputMode="numeric" value={f.realMonto} onChange={set('realMonto')} /></Campo>
            </div>
          </section>
        </>
      )}

      {error && <p className="error" role="alert">{error}</p>}
      <div className="nuevo-pie">
        <button type="button" className="btn" onClick={onCancelar}>Cancelar</button>
        <button className="btn primario" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar y abrir la sala'}</button>
      </div>
    </form>
  )
}

function Campo({ label, children, ancho }: { label: string; children: React.ReactNode; ancho?: boolean }) {
  return <label className={`campo ${ancho ? 'ancho' : ''}`}><span>{label}</span>{children}</label>
}
