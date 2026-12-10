/** Histograma simple en SVG. */
export function Histograma({ valores, bins, formato, titulo }: { valores: number[]; bins: number; formato: (n: number) => string; titulo: string }) {
  if (!valores.length) return <div className="histo vacio">Esperando resultados…</div>
  const min = Math.min(...valores)
  const max = Math.max(...valores)
  const ancho = max === min ? 1 : (max - min) / bins
  const cuentas = Array.from({ length: bins }, () => 0)
  valores.forEach((v) => { cuentas[Math.min(bins - 1, Math.floor((v - min) / ancho))]++ })
  const top = Math.max(...cuentas)
  const W = 520, H = 180, pad = 26
  const bw = (W - pad * 2) / bins
  return (
    <figure className="histo">
      <figcaption>{titulo}</figcaption>
      <svg viewBox={`0 0 ${W} ${H + 34}`} role="img" aria-label={titulo}>
        <line x1={pad} x2={W - pad} y1={H} y2={H} className="eje" />
        {cuentas.map((c, i) => {
          const h = top ? (c / top) * (H - 20) : 0
          return (
            <g key={i}>
              <rect x={pad + i * bw + 3} y={H - h} width={bw - 6} height={h} rx={4} className="barra" style={{ transitionDelay: `${i * 30}ms` }} />
              {c > 0 && <text x={pad + i * bw + bw / 2} y={H - h - 6} textAnchor="middle" className="cuenta">{c}</text>}
            </g>
          )
        })}
        <text x={pad} y={H + 22} className="tick">{formato(min)}</text>
        <text x={W - pad} y={H + 22} textAnchor="end" className="tick">{formato(max)}</text>
      </svg>
    </figure>
  )
}
