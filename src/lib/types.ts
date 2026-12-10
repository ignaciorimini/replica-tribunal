export type Mensaje = {
  id: number
  corrida_id: string
  etapa: 'alegato' | 'replica' | 'arbitro' | 'voto' | 'veredicto'
  emisor: string
  destinatario: string
  texto: string
  datos: Record<string, any>
  created_at: string
}

export type Corrida = {
  id: string
  lote_id: string | null
  indice: number
  estado: 'pendiente' | 'en_curso' | 'terminada' | 'error'
  variante: { orden_alegatos?: string[]; orden_jueces?: string[]; intensidades?: string[] }
  tachadas: number
  resultado: null | {
    porcentaje: number
    monto: number
    formula: string
    cita_mas_pesada: string | null
    votos: { juez: string; perfil: string; porcentaje: number; cita_decisiva: string; argumento_decisivo: string; lado_favorecido: string }[]
  }
  error: string | null
}

export type Legajo = {
  aviso: string
  actora: { nombre: string; edad: number; oficio: string; ingreso_base_mensual: number }
  demandada: string
  hechos: { id: string; texto: string; fuente: string; afirma: string }[]
  pretension: { porcentaje_reclamado: number; detalle: string }
  defensas_art: string[]
  pruebas: { id: string; tipo: string; texto: string }[]
}
