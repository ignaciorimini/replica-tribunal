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

export type Voto = {
  juez: string; perfil: string; porcentaje: number
  fisico?: number; descuento_preexistencia?: number; psiquico?: number; ponderacion?: number; rechazo_formal?: boolean
  cita_decisiva: string; argumento_decisivo: string; lado_favorecido: string
}

export type Corrida = {
  id: string
  lote_id: string | null
  indice: number
  estado: 'pendiente' | 'en_curso' | 'terminada' | 'error'
  variante: { orden_alegatos?: string[]; orden_jueces?: string[]; intensidades?: string[]; control?: boolean }
  tachadas: number
  resultado: null | { porcentaje: number; monto: number; formula: string; cita_mas_pesada: string | null; control?: boolean; votos: Voto[] }
  error: string | null
}

export type Legajo = {
  aviso: string
  caratula: string
  fuero: string
  partes: {
    actora: { nombre: string; rol: string; edad_al_siniestro: number; abogado: string }
    demandada: { nombre: string; rol: string; abogado: string }
    empleadora_no_demandada?: string
  }
  datos_para_formula: { ibm: number; edad: number; nota: string }
  hechos: { id: string; texto: string; fuente: string; afirma: string; controvertido?: boolean }[]
  pretensiones: {
    actora: { incapacidad_reclamada_pct: number; incluye_dano_psicologico: boolean; monto_reclamado: number; otros: string[] }
    demandada: { pide: string; defensas: string[] }
  }
  pruebas: { id: string; tipo: string; texto: string }[]
}

export type ResultadoReal = {
  tipo: string
  meses_desde_demanda: number
  incapacidad_acordada_pct: number
  base_incapacidad: string
  monto_acuerdo: number
  concepto: string
  proporcion_sobre_reclamo: number
}
