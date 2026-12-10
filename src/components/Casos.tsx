import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Legajo } from '../lib/types'

export type CasoFila = { id: string; titulo: string; legajo: Legajo; owner: string | null; created_at: string }

export function Casos({ onAbrir, onNuevo, usuario }: { onAbrir: (id: string) => void; onNuevo: () => void; usuario: string }) {
  const [casos, setCasos] = useState<CasoFila[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [corridas, setCorridas] = useState<Record<string, number>>({})

  async function cargar() {
    const { data, error } = await supabase.from('casos').select('id, titulo, legajo, owner, created_at').order('created_at', { ascending: false })
    if (error) setError(error.message)
    // Sólo casos con el formato actual de legajo (los demos viejos no traen datos para la fórmula).
    setCasos(((data ?? []) as CasoFila[]).filter((c) => c.legajo?.datos_para_formula))
    const { data: c } = await supabase.from('corridas').select('caso_id')
    const n: Record<string, number> = {}
    for (const f of c ?? []) n[f.caso_id] = (n[f.caso_id] ?? 0) + 1
    setCorridas(n)
  }
  useEffect(() => { cargar() }, [])

  async function borrar(c: CasoFila) {
    if (!confirm(`¿Borrar "${c.titulo}" y todas sus corridas? No se puede deshacer.`)) return
    const { error } = await supabase.from('casos').delete().eq('id', c.id)
    if (error) setError(error.message)
    else cargar()
  }

  const propios = casos?.filter((c) => c.owner) ?? []
  const demos = casos?.filter((c) => !c.owner) ?? []

  return (
    <div className="casos">
      <header className="casos-head">
        <div>
          <h1 className="h1">Tus casos</h1>
          <p className="muted">Cada caso tiene su sala, sus veinte juicios y su grupo de control. Los que cargás son privados: sólo los ve {usuario}.</p>
        </div>
        <button className="btn primario" onClick={onNuevo}>Nuevo caso</button>
      </header>
      {error && <p className="error" role="alert">{error}</p>}

      <div className="tarjetas">
        <button className="tarjeta nueva" onClick={onNuevo}>
          <span className="mas" aria-hidden>+</span>
          <strong>Cargar un caso</strong>
          <small>Hechos, pruebas, lo que pide cada parte y la estrategia secreta de cada abogado.</small>
        </button>
        {propios.map((c) => <Tarjeta key={c.id} c={c} n={corridas[c.id] ?? 0} onAbrir={onAbrir} onBorrar={() => borrar(c)} />)}
        {casos === null && [0, 1].map((i) => <div key={i} className="tarjeta esqueleto" />)}
      </div>

      {demos.length > 0 && (
        <>
          <h2 className="grupo-t casos-sep"><span>Casos de demostración</span><span>{demos.length}</span></h2>
          <div className="tarjetas">
            {demos.map((c) => <Tarjeta key={c.id} c={c} n={corridas[c.id] ?? 0} onAbrir={onAbrir} />)}
          </div>
        </>
      )}
    </div>
  )
}

function Tarjeta({ c, n, onAbrir, onBorrar }: { c: CasoFila; n: number; onAbrir: (id: string) => void; onBorrar?: () => void }) {
  const l = c.legajo
  const pct = l?.pretensiones?.actora?.incapacidad_reclamada_pct
  return (
    <article className="tarjeta">
      <button className="tarjeta-abrir" onClick={() => onAbrir(c.id)} aria-label={`Abrir ${c.titulo}`} />
      <div className="tarjeta-top">
        <span className={`sello ${c.owner ? 'propio' : ''}`}>{c.owner ? 'Tuyo' : 'Demo'}</span>
        <span className="muted small">{new Date(c.created_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}</span>
      </div>
      <h3>{c.titulo}</h3>
      <p className="muted small tarjeta-fuero">{l?.fuero?.split('(')[0].trim() || 'Fuero laboral'}</p>
      <dl className="tarjeta-datos">
        <div><dt>Reclama</dt><dd className="tnum">{pct != null ? `${pct}%` : '—'}</dd></div>
        <div><dt>Hechos</dt><dd className="tnum">{l?.hechos?.length ?? 0}</dd></div>
        <div><dt>Pruebas</dt><dd className="tnum">{l?.pruebas?.length ?? 0}</dd></div>
        <div><dt>Corridas</dt><dd className="tnum">{n}</dd></div>
      </dl>
      <div className="tarjeta-pie">
        <span className="tarjeta-ir">Abrir sala →</span>
        {onBorrar && <button className="link peligro" onClick={onBorrar}>Borrar</button>}
      </div>
    </article>
  )
}
