// ÁRBITRO: código determinístico. Nunca llama a un modelo.
//
// 1. Extrae las citas [H#] y [P#] de un texto y tacha las que no existen en el legajo.
// 2. Calcula el monto con una fórmula de demostración, visible acá abajo.

export type Legajo = {
  // Datos para la fórmula: formato nuevo (datos_para_formula) o el del caso de demo (actora).
  datos_para_formula?: { ibm: number; edad: number }
  actora?: { edad: number; ingreso_base_mensual: number }
  hechos: { id: string }[]
  pruebas: { id: string }[]
}

export function datosFormula(l: Legajo) {
  if (l.datos_para_formula) return { ibm: l.datos_para_formula.ibm, edad: l.datos_para_formula.edad }
  return { ibm: l.actora!.ingreso_base_mensual, edad: l.actora!.edad }
}

export type RevisionCitas = {
  validas: string[]
  tachadas: string[]
  textoMarcado: string
}

const CITA = /\[([HP])\s*(\d+)\]/gi

export function revisarCitas(texto: string, legajo: Legajo): RevisionCitas {
  const existentes = new Set([...legajo.hechos.map((h) => h.id), ...legajo.pruebas.map((p) => p.id)])
  const validas = new Set<string>()
  const tachadas = new Set<string>()
  const textoMarcado = texto.replace(CITA, (_m, letra: string, num: string) => {
    const id = `${letra.toUpperCase()}${Number(num)}`
    if (existentes.has(id)) {
      validas.add(id)
      return `[${id}]`
    }
    tachadas.add(id)
    return `[~~${id}~~ TACHADA: no existe en el legajo]`
  })
  return { validas: [...validas], tachadas: [...tachadas], textoMarcado }
}

// ─────────────────────────────────────────────────────────────
// FÓRMULA DE DEMOSTRACIÓN (no es la fórmula legal vigente).
// monto = 53 × ingreso base × (65 / edad) × porcentaje de incapacidad, más 20%.
// ─────────────────────────────────────────────────────────────
export function montoDemostracion(ingresoBase: number, edad: number, porcentaje: number): number {
  const base = 53 * ingresoBase * (65 / edad) * (porcentaje / 100)
  return Math.round(base * 1.2)
}

export function mediana(valores: number[]): number {
  const v = [...valores].sort((a, b) => a - b)
  if (v.length === 0) return 0
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}

/** Veredicto: mediana de los porcentajes de los jueces → monto por fórmula. */
export function veredicto(legajo: Legajo, porcentajes: number[]) {
  const limpios = porcentajes.map((p) => Math.max(0, Math.min(100, Number(p) || 0)))
  const porcentaje = mediana(limpios)
  const { ibm, edad } = datosFormula(legajo)
  const monto = montoDemostracion(ibm, edad, porcentaje)
  return { porcentaje, monto, formula: '53 × ingreso base × (65 / edad) × % incapacidad × 1,2 (fórmula de demostración)' }
}
