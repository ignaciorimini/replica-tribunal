import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { lanzarCorrida } from '../lib/useCorrida'
import type { Corrida, Legajo } from '../lib/types'
import { Histograma } from './Histograma'

const N = 20
const pesos = (n: number) => `$ ${Math.round(n / 1e6).toLocaleString('es-AR')} M`

export function Lote({ legajo, onAbrir, seleccion }: { legajo: Legajo | null; onAbrir: (id: string) => void; seleccion: string | null }) {
  const [loteId, setLoteId] = useState<string | null>(() => localStorage.getItem('replica.lote'))
  const [corridas, setCorridas] = useState<Record<string, Corrida>>({})
  const [lanzando, setLanzando] = useState(false)

  useEffect(() => {
    if (!loteId) return
    let vivo = true
    const cargar = async () => {
      const { data } = await supabase.from('corridas').select('*').eq('lote_id', loteId)
      if (vivo && data) setCorridas((prev) => ({ ...prev, ...Object.fromEntries((data as Corrida[]).map((c) => [c.id, c])) }))
    }
    const canal = supabase
      .channel(`lote-${loteId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'corridas', filter: `lote_id=eq.${loteId}` },
        (p) => { const c = p.new as Corrida; if (c?.id) setCorridas((prev) => ({ ...prev, [c.id]: c })) })
      .subscribe(() => cargar())
    const t = setInterval(cargar, 5000)
    cargar()
    return () => { vivo = false; clearInterval(t); supabase.removeChannel(canal) }
  }, [loteId])

  async function lanzar() {
    setLanzando(true)
    const nuevo = crypto.randomUUID()
    localStorage.setItem('replica.lote', nuevo)
    const ids = Array.from({ length: N }, () => crypto.randomUUID())
    setCorridas(Object.fromEntries(ids.map((id, i) => [id, { id, lote_id: nuevo, indice: i, estado: 'pendiente', variante: {}, tachadas: 0, resultado: null, error: null } as Corrida])))
    setLoteId(nuevo)
    // 20 corridas en paralelo, escalonadas apenas para no saturar el proveedor del modelo.
    await Promise.allSettled(ids.map((id, i) => new Promise((r) => setTimeout(r, i * 150)).then(() => lanzarCorrida(id, i, nuevo))))
    setLanzando(false)
  }

  const lista = useMemo(() => Object.values(corridas).sort((a, b) => a.indice - b.indice), [corridas])
  const hechas = lista.filter((c) => c.estado === 'terminada' && c.resultado)
  const pct = hechas.map((c) => c.resultado!.porcentaje)
  const montos = hechas.map((c) => c.resultado!.monto)
  const med = (v: number[]) => { const s = [...v].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0 }
  const citas: Record<string, number> = {}
  hechas.forEach((c) => c.resultado!.votos.forEach((v) => { if (v.cita_decisiva) citas[v.cita_decisiva] = (citas[v.cita_decisiva] ?? 0) + 1 }))
  const ranking = Object.entries(citas).sort((a, b) => b[1] - a[1])
  const top = ranking[0]
  const fuenteTop = top && (legajo?.hechos.find((h) => h.id === top[0])?.texto ?? legajo?.pruebas.find((p) => p.id === top[0])?.texto)
  const totalTachadas = lista.reduce((s, c) => s + (c.tachadas ?? 0), 0)

  return (
    <section className="lote">
      <div className="lote-head">
        <div>
          <h2 className="h2">Veinte juicios, el mismo legajo</h2>
          <p className="muted">Cada corrida cambia el orden de los alegatos, el orden de los vocales y la intensidad de su perfil. Así se ve dónde caen los veredictos.</p>
        </div>
        <button className="btn primario" onClick={lanzar} disabled={lanzando || !legajo}>
          {lanzando ? 'Lanzando…' : lista.length ? 'Lanzar otras 20' : 'Lanzar 20 corridas'}
        </button>
      </div>

      {lista.length > 0 && (
        <>
          <div className="grilla" role="list">
            {lista.map((c) => (
              <button key={c.id} role="listitem" className={`celda est-${c.estado} ${c.tachadas ? 'con-tachadas' : ''} ${seleccion === c.id ? 'sel' : ''}`} onClick={() => onAbrir(c.id)} title="Ver su sala">
                <span className="celda-n tnum">#{String(c.indice + 1).padStart(2, '0')}</span>
                <span className="celda-v tnum">{c.resultado ? `${c.resultado.porcentaje}%` : c.estado === 'error' ? 'error' : c.estado === 'en_curso' ? 'en curso' : 'en cola'}</span>
                {c.tachadas > 0 && <span className="celda-t tnum">{c.tachadas} tachada{c.tachadas > 1 ? 's' : ''}</span>}
              </button>
            ))}
          </div>
          <div className="leyenda">
            <span><i className="sw en_curso" />en curso</span><span><i className="sw terminada" />terminada</span><span><i className="sw tachadas" />con citas tachadas</span><span><i className="sw error" />error</span>
            <span className="tnum">{hechas.length}/{lista.length} terminadas · {totalTachadas} citas tachadas</span>
          </div>

          <div className="stats">
            <div className="stat"><span>Mediana de incapacidad</span><strong className="tnum">{hechas.length ? `${med(pct)}%` : '—'}</strong><small className="tnum">{hechas.length ? `rango ${Math.min(...pct)}% – ${Math.max(...pct)}%` : 'esperando'}</small></div>
            <div className="stat"><span>Mediana del monto</span><strong className="tnum">{hechas.length ? pesos(med(montos)) : '—'}</strong><small className="tnum">{hechas.length ? `rango ${pesos(Math.min(...montos))} – ${pesos(Math.max(...montos))}` : 'fórmula de demostración'}</small></div>
            <div className="stat ancho"><span>El argumento que más pesó</span><strong>{top ? <><span className="cita grande">{top[0]}</span> <small className="tnum">elegida por {top[1]} de {hechas.length * 3} vocales</small></> : '—'}</strong><small>{fuenteTop ?? 'Se calcula con la cita decisiva de cada voto.'}</small></div>
          </div>

          <div className="histos">
            <Histograma titulo="Porcentaje de incapacidad" valores={pct} bins={8} formato={(n) => `${Math.round(n)}%`} />
            <Histograma titulo="Monto (fórmula de demostración)" valores={montos} bins={8} formato={pesos} />
          </div>
        </>
      )}
    </section>
  )
}
