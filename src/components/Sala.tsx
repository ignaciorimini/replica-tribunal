import { useMemo } from 'react'
import type { Legajo, Mensaje } from '../lib/types'

// Escena de la sala en SVG. Coordenadas en un lienzo de 1000 × 560.
const W = 1000
const H = 560
type Nodo = { id: string; x: number; y: number; ini: string; nombre: string; rol: string; tono: string }
export const NODOS: Record<string, Nodo> = {
  juez_1: { id: 'juez_1', x: 250, y: 104, ini: 'J1', nombre: 'Vocal 1', rol: '', tono: 'judge' },
  juez_2: { id: 'juez_2', x: 500, y: 84, ini: 'J2', nombre: 'Vocal 2', rol: '', tono: 'judge' },
  juez_3: { id: 'juez_3', x: 750, y: 104, ini: 'J3', nombre: 'Vocal 3', rol: '', tono: 'judge' },
  arbitro: { id: 'arbitro', x: 500, y: 300, ini: 'Á', nombre: 'Árbitro', rol: 'código, sin modelo', tono: 'arb' },
  actora: { id: 'actora', x: 150, y: 448, ini: 'A', nombre: 'Abogada actora', rol: 'trabajadora', tono: 'actora' },
  art: { id: 'art', x: 850, y: 448, ini: 'D', nombre: 'Abogado ART', rol: 'aseguradora', tono: 'art' },
}
const TRIBUNAL = { x: 500, y: 150 }

const ETAPAS = [
  { id: 'alegato', label: 'Alegato' },
  { id: 'replica', label: 'Réplica' },
  { id: 'voto', label: 'Voto' },
  { id: 'veredicto', label: 'Veredicto' },
] as const

function destino(m: Mensaje) {
  const n = NODOS[m.destinatario]
  return n ? { x: n.x, y: n.y } : TRIBUNAL
}

function curva(a: { x: number; y: number }, b: { x: number; y: number }) {
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2 - Math.min(90, Math.abs(a.x - b.x) * 0.18 + 30)
  return `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`
}

export function resumen(t: string, n = 150) {
  const limpio = t.replace(/\s+/g, ' ').trim()
  return limpio.length > n ? limpio.slice(0, n).replace(/\s\S*$/, '') + '…' : limpio
}

export function etapaVisible(m?: Mensaje, previas: Mensaje[] = []) {
  if (!m) return null
  if (m.etapa !== 'arbitro') return m.etapa
  const ant = [...previas].reverse().find((x) => x.etapa !== 'arbitro')
  return ant?.etapa ?? 'alegato'
}

export function Sala({ mensajes, cursor, legajo }: { mensajes: Mensaje[]; cursor: number; legajo: Legajo | null }) {
  const vistos = mensajes.slice(0, cursor)
  const actual = vistos[vistos.length - 1]
  const etapa = etapaVisible(actual, vistos.slice(0, -1))
  const etapaIdx = etapa ? ETAPAS.findIndex((e) => e.id === etapa) : -1

  const votos = useMemo(() => {
    const v: Record<string, Mensaje> = {}
    vistos.filter((m) => m.etapa === 'voto').forEach((m) => (v[m.emisor] = m))
    return v
  }, [vistos])
  const tachadas = useMemo(() => vistos.flatMap((m) => (m.etapa === 'arbitro' ? (m.datos.tachadas ?? []).map((c: string) => ({ c, quien: m.destinatario, id: m.id })) : [])), [vistos])
  const perfiles = useMemo(() => {
    const p: Record<string, string> = {}
    mensajes.filter((m) => m.etapa === 'voto').forEach((m) => (p[m.emisor] = m.datos.perfil))
    return p
  }, [mensajes])
  const veredicto = vistos.find((m) => m.etapa === 'veredicto')
  const alarma = actual?.etapa === 'arbitro' && (actual.datos.tachadas ?? []).length > 0
  const origen = actual ? NODOS[actual.emisor] : null
  const hasta = actual ? destino(actual) : null

  return (
    <div className="sala">
      <div className="sala-stage" style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="sala-svg" aria-label="Sala del tribunal">
          <defs>
            <radialGradient id="glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* estrado */}
          <path d={`M 140 40 L 860 40 Q 880 40 880 60 L 880 150 Q 880 170 860 170 L 140 170 Q 120 170 120 150 L 120 60 Q 120 40 140 40 Z`} className="estrado" />
          <text x={500} y={196} textAnchor="middle" className="estrado-label">TRIBUNAL · TRES VOCALES</text>
          {/* conexiones de fondo */}
          {['actora', 'art'].map((l) => (
            <g key={l}>
              <path d={curva(NODOS[l], NODOS.arbitro)} className="hilo" />
              <path d={curva(NODOS[l], TRIBUNAL)} className="hilo" />
            </g>
          ))}
          <path d={curva(NODOS.actora, NODOS.art)} className="hilo" />
          {['juez_1', 'juez_2', 'juez_3'].map((j) => <path key={j} d={`M ${NODOS[j].x} ${NODOS[j].y} L ${NODOS.arbitro.x} ${NODOS.arbitro.y}`} className="hilo" />)}

          {/* mensaje viajando */}
          {actual && origen && hasta && actual.etapa !== 'veredicto' && (
            <g key={actual.id} className={`viaje tono-${origen.tono}`}>
              <path d={curva(origen, hasta)} className="viaje-linea" pathLength={1} />
              <circle r={6} className="viaje-punto">
                <animateMotion dur="0.9s" fill="freeze" path={curva(origen, hasta)} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.2 0 0 1" />
              </circle>
            </g>
          )}

          {Object.values(NODOS).map((n) => {
            const activo = actual?.emisor === n.id
            const recibe = actual && NODOS[actual.destinatario]?.id === n.id
            const rojo = n.id === 'arbitro' && alarma
            return (
              <g key={n.id} transform={`translate(${n.x} ${n.y})`} className={`nodo tono-${n.tono} ${activo ? 'activo' : ''} ${recibe ? 'recibe' : ''} ${rojo ? 'alarma' : ''}`}>
                <circle r={86} fill="url(#glow)" className="nodo-glow" />
                <circle r={n.id === 'arbitro' ? 46 : 40} className="nodo-disco" />
                <circle r={n.id === 'arbitro' ? 54 : 47} className="nodo-anillo" />
                <text className="nodo-ini" textAnchor="middle" dy="0.34em">{n.ini}</text>
                <text className="nodo-nombre" textAnchor="middle" y={n.id.startsWith('juez') ? -58 : 74}>{n.nombre}</text>
                <text className="nodo-rol" textAnchor="middle" y={n.id.startsWith('juez') ? -42 : 92}>
                  {n.id.startsWith('juez') ? perfiles[n.id] ?? 'perfil declarado' : n.rol}
                </text>
              </g>
            )
          })}
        </svg>

        {/* fichas de voto sobre cada juez */}
        {Object.entries(votos).map(([j, m]) => (
          <div key={j} className={`ficha lado-${m.datos.lado_favorecido}`} style={pos(NODOS[j].x + 34, NODOS[j].y + 30)} title={m.datos.argumento_decisivo}>
            <span className="tnum">{m.datos.porcentaje}%</span>
          </div>
        ))}

        {/* citas tachadas junto al árbitro */}
        {tachadas.length > 0 && (
          <div className="tachadas-box" style={pos(NODOS.arbitro.x + 78, NODOS.arbitro.y - 40)}>
            <span className="tachadas-titulo">Tachadas</span>
            {tachadas.map((t, i) => (
              <span key={`${t.id}-${t.c}-${i}`} className="cita tachada">[{t.c}] <small>{t.quien === 'actora' ? 'actora' : 'ART'}</small></span>
            ))}
          </div>
        )}

        {/* globo del mensaje actual */}
        {actual && origen && actual.etapa !== 'veredicto' && (
          <div key={actual.id} className={`globo tono-${origen.tono} ${globoLado(origen.id)}`} style={pos(origen.x, origen.y)}>
            <span className="globo-etapa">{etiqueta(actual)}</span>
            <p>{resumen(actual.texto, actual.etapa === 'arbitro' ? 120 : 170)}</p>
          </div>
        )}

        {veredicto && (
          <div className="veredicto-card" style={pos(500, 300)}>
            <span className="globo-etapa">Veredicto · calculado por el árbitro</span>
            <strong className="tnum">{veredicto.datos.porcentaje}%</strong>
            <span className="tnum monto">$ {Number(veredicto.datos.monto).toLocaleString('es-AR')}</span>
            <small>Mediana de los votos · fórmula de demostración</small>
          </div>
        )}
        {!actual && (
          <div className="sala-vacia" style={pos(500, 300)}>
            {legajo ? 'La sala está lista. Iniciá un juicio para ver alegatos, réplicas y votos en vivo.' : 'Cargando legajo…'}
          </div>
        )}
      </div>

      <ol className="timeline" aria-label="Etapas">
        {ETAPAS.map((e, i) => (
          <li key={e.id} className={i < etapaIdx || (veredicto && i <= etapaIdx) ? 'hecha' : i === etapaIdx ? 'actual' : ''}>
            <span className="dot" />
            <span>{e.label}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function pos(x: number, y: number) {
  return { left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }
}
function globoLado(id: string) {
  if (id === 'actora') return 'g-derecha-arriba'
  if (id === 'art') return 'g-izquierda-arriba'
  if (id === 'arbitro') return 'g-abajo'
  if (id === 'juez_3') return 'g-izquierda-abajo'
  return 'g-derecha-abajo'
}
export function etiqueta(m: Mensaje) {
  const quien = m.emisor === 'actora' ? 'Actora' : m.emisor === 'art' ? 'ART' : m.emisor === 'arbitro' ? 'Árbitro' : `Vocal ${m.emisor.slice(-1)}`
  const que = { alegato: 'alegato', replica: 'réplica', arbitro: 'revisión de citas', voto: `voto · ${m.datos.porcentaje}%`, veredicto: 'veredicto' }[m.etapa]
  return `${quien} · ${que}`
}
