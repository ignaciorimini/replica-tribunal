// Edge Function "juicio": una corrida completa del tribunal simulado.
// Alegatos → árbitro → réplicas → árbitro → 3 votos → veredicto (árbitro).
// Cada paso se inserta en la base y llega al navegador por Realtime.
//
// POST { corrida_id: uuid, lote_id?: uuid, indice?: number }  (con el JWT de la sesión anónima)

import { createClient } from 'npm:@supabase/supabase-js@2'
import postgres from 'npm:postgres@3.4.5'
import { revisarCitas, veredicto, type Legajo } from '../_shared/arbitro.ts'
import { cors, json } from '../_shared/cors.ts'
import { llm, parseJson } from '../_shared/llm.ts'

const CASO = 'caso-demo-1'
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 4 })

type Lado = 'actora' | 'art'
const NOMBRE: Record<Lado, string> = { actora: 'abogada de la actora', art: 'abogado de la ART' }

// ── Perfiles de jueces (inventados y declarados) ─────────────────
const PERFILES = {
  protector: {
    nombre: 'Dra. Inés Ferreyra (ficticia)',
    perfil: 'Protectora del trabajador',
    base: 'Aplicás el principio protectorio: ante duda razonable sobre la prueba, resolvés a favor del trabajador. Valorás el impacto real de la lesión en la tarea habitual.',
  },
  estricto: {
    nombre: 'Dr. Tomás Saravia (ficticio)',
    perfil: 'Estricto con la prueba',
    base: 'Sólo das por acreditado lo que surge de prueba concreta (pericia, documentos, testigos). Desconfiás de lo meramente afirmado por las partes. No te mueve la retórica.',
  },
  promedio: {
    nombre: 'Dra. Valeria Quiroga (ficticia)',
    perfil: 'Promedio',
    base: 'Sos un juez promedio: sopesás ambas posiciones, das peso central a la pericia oficial y evitás extremos.',
  },
} as const
type PerfilId = keyof typeof PERFILES

// Variante determinística por índice: orden de alegatos, orden de los jueces e intensidad de cada perfil.
function varianteDe(indice: number) {
  const perms: PerfilId[][] = [
    ['protector', 'estricto', 'promedio'], ['estricto', 'promedio', 'protector'], ['promedio', 'protector', 'estricto'],
    ['protector', 'promedio', 'estricto'], ['estricto', 'protector', 'promedio'], ['promedio', 'estricto', 'protector'],
  ]
  const orden_jueces = perms[indice % perms.length]
  const intensidades = orden_jueces.map((_, k) => ((indice >> k) & 1 ? 'marcada' : 'moderada'))
  const orden_alegatos: Lado[] = indice % 2 === 0 ? ['actora', 'art'] : ['art', 'actora']
  return { orden_alegatos, orden_jueces, intensidades }
}

// ── Estrategia privada: se lee con el rol de Postgres de cada abogado ──
async function leerEstrategia(lado: Lado) {
  const rol = lado === 'actora' ? 'abogado_actora' : 'abogado_art'
  return await sql.begin(async (tx) => {
    await tx.unsafe(`set local role ${rol}`)
    // Sin filtro por lado: la RLS decide qué filas ve este rol.
    const filas = await tx`select lado, estrategia from public.estrategias where caso_id = ${CASO}`
    return { estrategia: filas.find((f) => f.lado === lado)?.estrategia ?? '', filasVisibles: filas.length, rol }
  })
}

async function insertar(corrida_id: string, etapa: string, emisor: string, destinatario: string, texto: string, datos: Record<string, unknown> = {}) {
  const { data, error } = await db.from('mensajes').insert({ corrida_id, etapa, emisor, destinatario, texto, datos }).select('id').single()
  if (error) throw error
  return data.id as number
}

async function arbitrar(corrida_id: string, mensaje_id: number, emisor: Lado, texto: string, legajo: Legajo) {
  const r = revisarCitas(texto, legajo)
  if (r.tachadas.length) {
    await db.from('tachadas').insert(r.tachadas.map((cita) => ({ corrida_id, mensaje_id, emisor, cita, motivo: 'La cita no existe en el legajo' })))
  }
  await insertar(corrida_id, 'arbitro', 'arbitro', emisor,
    r.tachadas.length
      ? `Tacho ${r.tachadas.map((c) => `[${c}]`).join(', ')}: no existe en el legajo. Válidas: ${r.validas.join(', ') || 'ninguna'}.`
      : `Citas verificadas: ${r.validas.join(', ') || 'ninguna'}. Nada para tachar.`,
    { validas: r.validas, tachadas: r.tachadas, revisa_mensaje: mensaje_id })
  return r
}

const SISTEMA_ABOGADO = (lado: Lado) =>
  `Sos ${NOMBRE[lado]} en un juicio laboral simulado y ficticio en Argentina. Escribís en español rioplatense, tono forense, claro y breve.
Reglas: usás SOLO el legajo y tu estrategia privada. Citás hechos como [H3] y pruebas como [P2] cada vez que te apoyás en algo.
No calculás montos de dinero: sólo hablás de porcentaje de incapacidad. No uses markdown ni títulos.`

async function correr(corrida_id: string, indice: number) {
  const { data: caso } = await db.from('casos').select('legajo').eq('id', CASO).single()
  const legajo = caso!.legajo as Legajo & Record<string, unknown>
  const v = varianteDe(indice)
  await db.from('corridas').update({ estado: 'en_curso', variante: v }).eq('id', corrida_id)
  const legajoTxt = JSON.stringify(legajo, null, 1)
  let tachadas = 0

  // 1) ALEGATOS (en paralelo; se publican en el orden de la variante)
  const est = { actora: await leerEstrategia('actora'), art: await leerEstrategia('art') }
  const alegatosTxt = Object.fromEntries(await Promise.all((['actora', 'art'] as Lado[]).map(async (lado) => [lado, await llm(
    SISTEMA_ABOGADO(lado),
    `LEGAJO:\n${legajoTxt}\n\nTU ESTRATEGIA PRIVADA (el otro abogado no la conoce):\n${est[lado].estrategia}\n\nEscribí tu alegato ante el tribunal en no más de 140 palabras. Cerrá pidiendo un porcentaje de incapacidad concreto.`,
    450,
  )]))) as Record<Lado, string>

  const marcados: Record<string, string> = {}
  for (const lado of v.orden_alegatos) {
    const id = await insertar(corrida_id, 'alegato', lado, 'tribunal', alegatosTxt[lado], { rol_db: est[lado].rol, estrategias_visibles: est[lado].filasVisibles })
    const r = await arbitrar(corrida_id, id, lado, alegatosTxt[lado], legajo)
    tachadas += r.tachadas.length
    marcados[`alegato_${lado}`] = r.textoMarcado
  }

  // 2) RÉPLICAS: cada uno lee el alegato del otro (ya revisado por el árbitro)
  const otro = (l: Lado): Lado => (l === 'actora' ? 'art' : 'actora')
  const replicasTxt = Object.fromEntries(await Promise.all((['actora', 'art'] as Lado[]).map(async (lado) => [lado, await llm(
    SISTEMA_ABOGADO(lado),
    `LEGAJO:\n${legajoTxt}\n\nTU ESTRATEGIA PRIVADA:\n${est[lado].estrategia}\n\nTU ALEGATO:\n${marcados[`alegato_${lado}`]}\n\nALEGATO DE LA CONTRAPARTE (${NOMBRE[otro(lado)]}):\n${marcados[`alegato_${otro(lado)}`]}\n\nEscribí una réplica de no más de 90 palabras respondiendo al punto más fuerte de la contraparte, citando [H#] y [P#].`,
    320,
  )]))) as Record<Lado, string>

  for (const lado of v.orden_alegatos) {
    const id = await insertar(corrida_id, 'replica', lado, otro(lado), replicasTxt[lado])
    const r = await arbitrar(corrida_id, id, lado, replicasTxt[lado], legajo)
    tachadas += r.tachadas.length
    marcados[`replica_${lado}`] = r.textoMarcado
  }
  await db.from('corridas').update({ tachadas }).eq('id', corrida_id)

  // 3) VOTOS de los tres jueces
  const expediente = v.orden_alegatos.map((l) => `ALEGATO ${NOMBRE[l].toUpperCase()}:\n${marcados[`alegato_${l}`]}`).join('\n\n') + '\n\n' +
    v.orden_alegatos.map((l) => `RÉPLICA ${NOMBRE[l].toUpperCase()}:\n${marcados[`replica_${l}`]}`).join('\n\n')

  type Voto = { porcentaje: number; fundamentos: string; argumento_decisivo: string; cita_decisiva: string; lado_favorecido: string }
  const votos = await Promise.all(v.orden_jueces.map(async (pid, k) => {
    const p = PERFILES[pid]
    const sistema = `Sos ${p.nombre}, juez/a laboral en un tribunal simulado y ficticio. Perfil declarado: ${p.perfil}. ${p.base} Intensidad del perfil: ${v.intensidades[k]}.
Las citas marcadas como TACHADA fueron anuladas por el árbitro: no les des valor y podés señalarlo.
Respondés SOLO con un objeto JSON válido, sin texto extra.`
    const usuario = `LEGAJO:\n${legajoTxt}\n\n${expediente}\n\nVotá. Formato exacto:
{"porcentaje": <número 0-100, incapacidad que reconocés>, "fundamentos": "<máx 60 palabras, citando [H#]/[P#]>", "argumento_decisivo": "<una frase: qué argumento te movió>", "cita_decisiva": "<la cita que más pesó, ej. P1>", "lado_favorecido": "actora|art|intermedio"}
No calcules montos de dinero.`
    let voto: Voto
    try {
      voto = parseJson<Voto>(await llm(sistema, usuario, 400, 0.8))
    } catch {
      voto = parseJson<Voto>(await llm(sistema, usuario + '\nDevolvé únicamente JSON.', 400, 0.5))
    }
    voto.porcentaje = Math.max(0, Math.min(100, Number(voto.porcentaje) || 0))
    voto.cita_decisiva = String(voto.cita_decisiva ?? '').replace(/[\[\]\s]/g, '').toUpperCase()
    return { juez: `juez_${k + 1}`, perfil_id: pid, nombre: p.nombre, perfil: p.perfil, intensidad: v.intensidades[k], ...voto }
  }))

  for (const voto of votos) {
    await insertar(corrida_id, 'voto', voto.juez, 'arbitro', voto.fundamentos, voto)
  }

  // 4) VEREDICTO: lo calcula el árbitro (código), nunca un modelo.
  const ver = veredicto(legajo, votos.map((x) => x.porcentaje))
  const conteo: Record<string, number> = {}
  for (const x of votos) if (x.cita_decisiva) conteo[x.cita_decisiva] = (conteo[x.cita_decisiva] ?? 0) + 1
  const cita_mas_pesada = Object.entries(conteo).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  await insertar(corrida_id, 'veredicto', 'arbitro', 'tribunal',
    `Veredicto: mediana ${ver.porcentaje}% de incapacidad. Monto (fórmula de demostración): $ ${ver.monto.toLocaleString('es-AR')}.`,
    { ...ver, cita_mas_pesada })
  await db.from('corridas').update({
    estado: 'terminada', tachadas,
    resultado: { ...ver, cita_mas_pesada, votos: votos.map(({ juez, perfil, porcentaje, cita_decisiva, argumento_decisivo, lado_favorecido }) => ({ juez, perfil, porcentaje, cita_decisiva, argumento_decisivo, lado_favorecido })) },
  }).eq('id', corrida_id)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const jwt = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
  const { data: u } = await db.auth.getUser(jwt)
  if (!u?.user) return json({ error: 'Necesitás una sesión (anónima) de Supabase' }, 401)

  const { corrida_id, lote_id = null, indice = 0 } = await req.json().catch(() => ({}))
  if (!corrida_id) return json({ error: 'falta corrida_id' }, 400)
  const { error } = await db.from('corridas').insert({ id: corrida_id, user_id: u.user.id, lote_id, caso_id: CASO, indice, variante: varianteDe(indice) })
  if (error) return json({ error: error.message }, 400)

  const tarea = correr(corrida_id, indice).catch(async (e) => {
    console.error(e)
    await db.from('corridas').update({ estado: 'error', error: String(e?.message ?? e).slice(0, 500) }).eq('id', corrida_id)
  })
  // @ts-ignore EdgeRuntime existe en Supabase Edge Functions
  EdgeRuntime.waitUntil(tarea)
  return json({ ok: true, corrida_id }, 202)
})
