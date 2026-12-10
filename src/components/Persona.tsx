// Personajes vectoriales de la sala. Cada uno se dibuja en un círculo de radio R centrado en (0,0).
// Ficticios: no representan a ninguna persona real.

type Rasgos = {
  piel: string
  sombra: string
  pelo: string
  ropa: string
  detalle: string
  peinado: 'corto' | 'bob' | 'rodete' | 'canoso' | 'largo'
  anteojos?: boolean
  toga?: boolean
}

const PERSONAS: Record<string, Rasgos> = {
  actora: { piel: '#e3b48f', sombra: '#c99673', pelo: '#2b2420', ropa: '#283041', detalle: 'var(--actora)', peinado: 'corto' },
  art: { piel: '#f0cbb0', sombra: '#d7ab8d', pelo: '#7a4a2c', ropa: '#2c2f3a', detalle: 'var(--art)', peinado: 'bob' },
  juez_1: { piel: '#b47d5a', sombra: '#956246', pelo: '#1d1714', ropa: '#16161a', detalle: '#f4f1ea', peinado: 'rodete', toga: true },
  juez_2: { piel: '#eac2a3', sombra: '#cfa283', pelo: '#c9c6c0', ropa: '#16161a', detalle: '#f4f1ea', peinado: 'canoso', anteojos: true, toga: true },
  juez_3: { piel: '#d9a27c', sombra: '#bd8462', pelo: '#3b2a20', ropa: '#16161a', detalle: '#f4f1ea', peinado: 'largo', anteojos: true, toga: true },
}

export function Persona({ id, r }: { id: string; r: number }) {
  const p = PERSONAS[id]
  const clip = `clip-${id}`
  if (!p) return <Arbitro r={r} />
  // Todo se dibuja en un lienzo de radio 40 y se escala.
  const s = r / 40
  return (
    <g className="persona" transform={`scale(${s})`}>
      <defs>
        <clipPath id={clip}><circle r={40} /></clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <circle r={40} className="persona-fondo" />
        <g transform="translate(0 7) scale(1.18)">
        {/* pelo de atrás */}
        {p.peinado === 'bob' && <path d="M -19 -8 C -22 -30 22 -30 19 -8 L 20 14 C 12 18 -12 18 -20 14 Z" fill={p.pelo} />}
        {p.peinado === 'largo' && <path d="M -18 -6 C -21 -30 21 -30 18 -6 L 22 26 C 10 30 -10 30 -22 26 Z" fill={p.pelo} />}
        {p.peinado === 'rodete' && <circle cx={0} cy={-25} r={8} fill={p.pelo} />}
        {/* cuello */}
        <rect x={-6} y={4} width={12} height={16} rx={3} fill={p.sombra} />
        {/* cuerpo */}
        <path d="M -38 46 C -38 26 -24 17 0 17 C 24 17 38 26 38 46 Z" fill={p.ropa} />
        {p.toga ? (
          <>
            {/* cuello blanco de la toga */}
            <path d="M -10 17 L 0 30 L 10 17 Z" fill={p.detalle} />
            <path d="M -2 27 L -4 40 L 0 42 L 4 40 L 2 27 Z" fill={p.detalle} opacity={0.9} />
            <path d="M -38 46 C -36 30 -26 21 -12 18 L -6 46 Z" fill="#0d0d10" opacity={0.55} />
            <path d="M 38 46 C 36 30 26 21 12 18 L 6 46 Z" fill="#0d0d10" opacity={0.55} />
          </>
        ) : (
          <>
            {/* camisa y solapas */}
            <path d="M -9 17 L 0 36 L 9 17 Z" fill="#f3efe8" />
            <path d="M -9 17 L -14 22 L -4 40 L 0 36 Z" fill="#00000033" />
            <path d="M 9 17 L 14 22 L 4 40 L 0 36 Z" fill="#00000033" />
            {p.peinado === 'corto' ? (
              <path d="M -2.6 19 L 2.6 19 L 3.6 34 L 0 38 L -3.6 34 Z" fill={p.detalle} />
            ) : (
              <circle cx={0} cy={22} r={2.4} fill={p.detalle} />
            )}
          </>
        )}
        {/* cabeza */}
        <ellipse cx={-14.5} cy={-4} rx={3} ry={4.2} fill={p.sombra} />
        <ellipse cx={14.5} cy={-4} rx={3} ry={4.2} fill={p.sombra} />
        <ellipse cx={0} cy={-6} rx={14} ry={16.5} fill={p.piel} />
        {/* pelo de adelante */}
        {p.peinado === 'corto' && <path d="M -14.5 -8 C -16 -26 -4 -27 2 -25 C 12 -26 17 -18 14.5 -8 C 12 -15 6 -18 -2 -17 C -8 -16 -12 -13 -14.5 -8 Z" fill={p.pelo} />}
        {p.peinado === 'bob' && <path d="M -15 -6 C -16 -26 16 -27 15 -6 C 11 -14 4 -18 -6 -15 C -10 -13 -13 -10 -15 -6 Z" fill={p.pelo} />}
        {p.peinado === 'rodete' && <path d="M -14.5 -7 C -15 -25 15 -25 14.5 -7 C 10 -17 -10 -17 -14.5 -7 Z" fill={p.pelo} />}
        {p.peinado === 'canoso' && (
          <>
            <path d="M -14.8 -5 C -17 -14 -13 -21 -8 -22 C -11 -17 -12 -11 -12 -5 Z" fill={p.pelo} />
            <path d="M 14.8 -5 C 17 -14 13 -21 8 -22 C 11 -17 12 -11 12 -5 Z" fill={p.pelo} />
            <path d="M -9 -21 C -4 -24 4 -24 9 -21 C 4 -22.5 -4 -22.5 -9 -21 Z" fill={p.pelo} />
          </>
        )}
        {p.peinado === 'largo' && <path d="M -15 -4 C -17 -27 17 -27 15 -4 C 13 -12 8 -17 0 -18 C -6 -17 -12 -12 -15 -4 Z" fill={p.pelo} />}
        {/* cara */}
        <circle cx={-5} cy={-4} r={1.5} fill="#241c18" />
        <circle cx={5} cy={-4} r={1.5} fill="#241c18" />
        <path d="M -4 5 Q 0 7.5 4 5" stroke="#5a3a2c" strokeWidth={1.3} fill="none" strokeLinecap="round" />
        {p.peinado === 'canoso' && <path d="M -7 -9 L -3 -9 M 3 -9 L 7 -9" stroke={p.pelo} strokeWidth={1.6} strokeLinecap="round" />}
        {p.anteojos && (
          <g stroke="#1b1b1f" strokeWidth={1.3} fill="#ffffff22">
            <rect x={-10} y={-7.5} width={8} height={6.5} rx={2.4} />
            <rect x={2} y={-7.5} width={8} height={6.5} rx={2.4} />
            <path d="M -2 -4.5 L 2 -4.5" fill="none" />
          </g>
        )}
        </g>
      </g>
    </g>
  )
}

// El árbitro no es una persona: es código. Se dibuja como un sello con llaves.
function Arbitro({ r }: { r: number }) {
  return (
    <g className="persona arbitro-sello">
      <circle r={r} className="persona-fondo" />
      <text textAnchor="middle" dy="0.35em" className="arbitro-glifo">{'{ }'}</text>
    </g>
  )
}
