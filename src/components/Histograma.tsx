type Marca = { valor: number; etiqueta: string; tono: 'real' | 'control' }

/** Histograma en SVG con marcas de referencia (resultado real, mediana del control). */
export function Histograma({ valores, bins, formato, titulo, marcas = [], dominio }: {
  valores: number[]; bins: number; formato: (n: number) => string; titulo: string; marcas?: Marca[]; dominio?: [number, number]
}) {
  const W = 560, H = 190, pad = 28
  const todos = [...valores, ...marcas.map((m) => m.valor)]
  const min = dominio?.[0] ?? (todos.length ? Math.min(...todos) * 0.9 : 0)
  const max = dominio?.[1] ?? (todos.length ? Math.max(...todos) * 1.05 : 1)
  const ancho = (max - min) / bins || 1
  const cuentas = Array.from({ length: bins }, () => 0)
  valores.forEach((v) => { cuentas[Math.max(0, Math.min(bins - 1, Math.floor((v - min) / ancho)))]++ })
  const top = Math.max(1, ...cuentas)
  const bw = (W - pad * 2) / bins
  const x = (v: number) => pad + ((v - min) / (max - min || 1)) * (W - pad * 2)
  return (
    <figure className="histo">
      <figcaption>{titulo}</figcaption>
      <svg viewBox={`0 0 ${W} ${H + 40}`} role="img" aria-label={titulo}>
        <line x1={pad} x2={W - pad} y1={H} y2={H} className="eje" />
        {cuentas.map((c, i) => {
          const h = (c / top) * (H - 34)
          return (
            <g key={i}>
              <rect x={pad + i * bw + 3} y={H - h} width={Math.max(0, bw - 6)} height={h} rx={3} className="barra" />
              {c > 0 && <text x={pad + i * bw + bw / 2} y={H - h - 7} textAnchor="middle" className="cuenta">{c}</text>}
            </g>
          )
        })}
        {marcas.map((m) => (
          <g key={m.etiqueta} className={`marca ${m.tono}`}>
            <line x1={x(m.valor)} x2={x(m.valor)} y1={10} y2={H} />
            <text x={x(m.valor) + 6} y={20}>{m.etiqueta}</text>
          </g>
        ))}
        <text x={pad} y={H + 24} className="tick">{formato(min)}</text>
        <text x={W - pad} y={H + 24} textAnchor="end" className="tick">{formato(max)}</text>
      </svg>
      {!valores.length && <p className="histo-espera">Esperando resultados…</p>}
    </figure>
  )
}
