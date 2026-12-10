import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { lanzarCorrida } from '../lib/useCorrida'
import type { Corrida, Legajo, ResultadoReal } from '../lib/types'
import { Histograma } from './Histograma'

const N = 20
const N_CONTROL = 6
const pesos = (n: number) => `$ ${(n / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 })} M`
const pct = (n: number) => `${n.toLocaleString('es-AR', { maximumFractionDigits: 1 })}%`
const mediana = (v: number[]) => { const s = [...v].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : NaN }

type Props = { casoId: string; legajo: Legajo | null; real: ResultadoReal | null; onAbrir: (id: string) => void; seleccion: string | null }

export function Lote({ casoId, legajo, real, onAbrir, seleccion }: Props) {
  const [loteId, setLoteId] = useState<string | null>(() => localStorage.getItem('replica.lote.' + casoId))
  const [corridas, setCorridas] = useState<Record<string, Corrida>>({})
  const [lanzando, setLanzando] = useState(false)
  const [verReal, setVerReal] = useState(false)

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
    localStorage.setItem('replica.lote.' + casoId, nuevo)
    const plan = [
      ...Array.from({ length: N }, (_, i) => ({ id: crypto.randomUUID(), indice: i, control: false })),
      ...Array.from({ length: N_CONTROL }, (_, i) => ({ id: crypto.randomUUID(), indice: N + i, control: true })),
    ]
    setCorridas(Object.fromEntries(plan.map((p) => [p.id, { id: p.id, lote_id: nuevo, indice: p.indice, estado: 'pendiente', variante: { control: p.control }, tachadas: 0, resultado: null, error: null } as Corrida])))
    setLoteId(nuevo)
    await Promise.allSettled(plan.map((p, i) => new Promise((r) => setTimeout(r, i * 120)).then(() => lanzarCorrida(casoId, p.id, p.indice, nuevo, p.control))))
    setLanzando(false)
  }

  const lista = useMemo(() => Object.values(corridas).sort((a, b) => a.indice - b.indice), [corridas])
  const litigadas = lista.filter((c) => !c.variante?.control)
  const control = lista.filter((c) => c.variante?.control)
  const hechas = litigadas.filter((c) => c.estado === 'terminada' && c.resultado)
  const hechasCtl = control.filter((c) => c.estado === 'terminada' && c.resultado)
  const p = hechas.map((c) => c.resultado!.porcentaje)
  const pc = hechasCtl.map((c) => c.resultado!.porcentaje)
  const montos = hechas.map((c) => c.resultado!.monto)
  const medL = mediana(p), medC = mediana(pc)
  const efecto = Number.isFinite(medL) && Number.isFinite(medC) ? medL - medC : NaN
  const rechazos = hechas.reduce((s, c) => s + c.resultado!.votos.filter((v) => v.rechazo_formal).length, 0)

  const citas: Record<string, number> = {}
  hechas.forEach((c) => c.resultado!.votos.forEach((v) => { if (v.cita_decisiva) citas[v.cita_decisiva] = (citas[v.cita_decisiva] ?? 0) + 1 }))
  const top = Object.entries(citas).sort((a, b) => b[1] - a[1])[0]
  const fuenteTop = top && (legajo?.hechos.find((h) => h.id === top[0])?.texto ?? legajo?.pruebas.find((x) => x.id === top[0])?.texto)
  const totalTachadas = lista.reduce((s, c) => s + (c.tachadas ?? 0), 0)
  const listo = hechas.length > 0

  const marcas = [
    ...(Number.isFinite(medC) ? [{ valor: medC, etiqueta: `control ${pct(medC)}`, tono: 'control' as const }] : []),
    ...(verReal && real ? [{ valor: real.incapacidad_acordada_pct, etiqueta: `real ${pct(real.incapacidad_acordada_pct)}`, tono: 'real' as const }] : []),
  ]
  const maxPct = Math.max(legajo?.pretensiones.actora.incapacidad_reclamada_pct ?? 12, ...p, ...pc)

  const Celda = (c: Corrida) => (
    <button key={c.id} className={`celda est-${c.estado} ${c.tachadas ? 'con-tachadas' : ''} ${seleccion === c.id ? 'sel' : ''}`} onClick={() => onAbrir(c.id)} title="Abrir su sala">
      <span className="celda-n tnum">{c.variante?.control ? 'C' : '#'}{String((c.variante?.control ? c.indice - N : c.indice) + 1).padStart(2, '0')}</span>
      <span className="celda-v tnum">{c.resultado ? pct(c.resultado.porcentaje) : c.estado === 'error' ? 'error' : c.estado === 'en_curso' ? 'en sala' : 'en cola'}</span>
      {c.tachadas > 0 && <span className="celda-t tnum">{c.tachadas} tachada{c.tachadas > 1 ? 's' : ''}</span>}
    </button>
  )

  return (
    <section className="lote">
      <div className="lote-head">
        <div>
          <h2 className="h2">Veinte juicios y un grupo de control</h2>
          <p className="muted">Las 20 corridas litigan el mismo expediente variando el orden de los alegatos, el de los vocales y la intensidad de su perfil. Las 6 de control usan a los mismos jueces, con el mismo legajo, pero <em>sin abogados</em>. La diferencia entre ambas medianas es el efecto de litigar.</p>
        </div>
        <button className="btn primario" onClick={lanzar} disabled={lanzando || !legajo}>
          {lanzando ? 'Convocando…' : lista.length ? 'Volver a correr' : `Lanzar ${N} + ${N_CONTROL} corridas`}
        </button>
      </div>

      {lista.length > 0 && (
        <>
          <div className="grupo-t"><span>Litigadas</span><span className="tnum">{hechas.length}/{litigadas.length}</span></div>
          <div className="grilla" role="list">{litigadas.map(Celda)}</div>
          <div className="grupo-t"><span>Control · sin alegatos</span><span className="tnum">{hechasCtl.length}/{control.length}</span></div>
          <div className="grilla control" role="list">{control.map(Celda)}</div>
          <div className="leyenda">
            <span><i className="sw en_curso" />en sala</span><span><i className="sw terminada" />terminada</span><span><i className="sw tachadas" />con citas tachadas</span><span><i className="sw error" />error</span>
            <span className="tnum">{totalTachadas} citas tachadas · {rechazos} votos de rechazo formal</span>
          </div>

          <div className="comparacion">
            <div className="cmp">
              <span>Mediana litigada</span>
              <strong className="tnum">{listo ? pct(medL) : '—'}</strong>
              <small className="tnum">{listo ? `rango ${pct(Math.min(...p))} – ${pct(Math.max(...p))}` : 'esperando'}</small>
            </div>
            <div className="cmp">
              <span>Mediana de control</span>
              <strong className="tnum">{hechasCtl.length ? pct(medC) : '—'}</strong>
              <small className="tnum">{Number.isFinite(efecto) ? `efecto de litigar: ${efecto > 0 ? '+' : ''}${pct(efecto)}` : 'sin alegatos'}</small>
            </div>
            <div className={`cmp real ${verReal ? 'visible' : ''}`}>
              <span>Lo que pasó en realidad</span>
              {real ? (
                verReal ? (
                  <>
                    <strong className="tnum">{pct(real.incapacidad_acordada_pct)}</strong>
                    <small>{real.tipo} a los {real.meses_desde_demanda} meses · {pesos(real.monto_acuerdo)} con intereses</small>
                  </>
                ) : (
                  <button className="revelar" onClick={() => setVerReal(true)}>Revelar resultado real<small>ningún agente lo vio</small></button>
                )
              ) : <strong>—</strong>}
            </div>
            <div className="cmp">
              <span>Lo que más pesó</span>
              <strong>{top ? <span className="cita grande">{top[0]}</span> : '—'}</strong>
              <small>{fuenteTop ? `${fuenteTop.slice(0, 110)}${fuenteTop.length > 110 ? '…' : ''}` : 'la cita decisiva de cada voto'}</small>
            </div>
          </div>

          <div className="histos">
            <Histograma titulo="Incapacidad · corridas litigadas" valores={p} bins={12} formato={pct} marcas={marcas} dominio={[0, Math.ceil(maxPct)]} />
            <Histograma titulo="Capital por fórmula (sin intereses ni RIPTE)" valores={montos} bins={10} formato={pesos} />
          </div>
        </>
      )}
    </section>
  )
}
