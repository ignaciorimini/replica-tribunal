import { useEffect, useRef } from 'react'
import type { Legajo, Mensaje } from '../lib/types'
import { etiqueta } from './Sala'
import { TextoConCitas } from './Texto'

export function Transcripcion({ mensajes, legajo }: { mensajes: Mensaje[]; legajo: Legajo | null }) {
  const fin = useRef<HTMLDivElement>(null)
  useEffect(() => { fin.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [mensajes.length])
  if (!mensajes.length) return <p className="vacio">Todavía no hay intervenciones.</p>
  return (
    <div className="transcripcion">
      {mensajes.map((m) => (
        <article key={m.id} className={`intervencion e-${m.emisor.startsWith('juez') ? 'juez' : m.emisor} et-${m.etapa}`}>
          <header>{etiqueta(m)}</header>
          <p><TextoConCitas texto={m.texto} legajo={legajo} /></p>
          {m.etapa === 'voto' && m.datos.argumento_decisivo && (
            <p className="decisivo">Lo que más pesó: {m.datos.argumento_decisivo} {m.datos.cita_decisiva && <span className="cita">{m.datos.cita_decisiva}</span>}</p>
          )}
        </article>
      ))}
      <div ref={fin} />
    </div>
  )
}
