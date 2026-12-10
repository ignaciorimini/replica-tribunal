import { useEffect, useRef, useState } from 'react'
import type { Legajo, Mensaje } from '../lib/types'
import { etiqueta } from './Sala'
import { TextoConCitas } from './Texto'

function Prompt({ p }: { p: { sistema: string; usuario: string } }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <div className="prompt">
      <button className="prompt-btn" onClick={() => setAbierto((a) => !a)} aria-expanded={abierto}>
        {abierto ? 'Ocultar prompt' : 'Ver el prompt exacto'}
      </button>
      {abierto && (
        <div className="prompt-body">
          <span>Sistema</span>
          <pre>{p.sistema}</pre>
          <span>Pedido</span>
          <pre>{p.usuario}</pre>
        </div>
      )}
    </div>
  )
}

function Desglose({ d }: { d: Record<string, any> }) {
  if (d.rechazo_formal) return <p className="desglose"><b>Rechazo formal</b>: no entra al fondo → 0%</p>
  if (d.fisico === undefined) return null
  return (
    <p className="desglose tnum">
      físico {d.fisico} − previo {d.descuento_preexistencia} + psíquico {d.psiquico} + ponderación {d.ponderacion} = <b>{d.porcentaje}%</b>
    </p>
  )
}

export function Transcripcion({ mensajes, legajo }: { mensajes: Mensaje[]; legajo: Legajo | null }) {
  const fin = useRef<HTMLDivElement>(null)
  useEffect(() => { fin.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [mensajes.length])
  if (!mensajes.length) return <p className="vacio">Todavía no hay intervenciones. Las actas se completan a medida que hablan las partes.</p>
  return (
    <div className="transcripcion">
      {mensajes.map((m) => (
        <article key={m.id} className={`intervencion e-${m.emisor.startsWith('juez') ? 'juez' : m.emisor} et-${m.etapa}`}>
          <header>{etiqueta(m)}</header>
          <p><TextoConCitas texto={m.texto} legajo={legajo} /></p>
          {m.etapa === 'voto' && <Desglose d={m.datos} />}
          {m.etapa === 'voto' && m.datos.argumento_decisivo && (
            <p className="decisivo">Lo que más pesó: {m.datos.argumento_decisivo} {m.datos.cita_decisiva && <span className="cita">{m.datos.cita_decisiva}</span>}</p>
          )}
          {m.datos.prompt && <Prompt p={m.datos.prompt} />}
        </article>
      ))}
      <div ref={fin} />
    </div>
  )
}
