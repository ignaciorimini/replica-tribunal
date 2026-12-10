import type { Legajo } from '../lib/types'

/** Renderiza un texto con sus citas [H#]/[P#] como fichas; las inexistentes, tachadas en rojo. */
export function TextoConCitas({ texto, legajo }: { texto: string; legajo: Legajo | null }) {
  const ids = new Set([...(legajo?.hechos ?? []).map((h) => h.id), ...(legajo?.pruebas ?? []).map((p) => p.id)])
  const partes = texto.split(/(\[[HP]\s*\d+\])/gi)
  return (
    <>
      {partes.map((p, i) => {
        const m = p.match(/^\[([HP])\s*(\d+)\]$/i)
        if (!m) return <span key={i}>{p}</span>
        const id = `${m[1].toUpperCase()}${Number(m[2])}`
        const ok = ids.has(id)
        const fuente = legajo?.hechos.find((h) => h.id === id)?.texto ?? legajo?.pruebas.find((x) => x.id === id)?.texto
        return (
          <span key={i} className={`cita ${ok ? '' : 'tachada'}`} title={ok ? fuente : 'Tachada por el árbitro: no existe en el legajo'}>
            {id}
          </span>
        )
      })}
    </>
  )
}
