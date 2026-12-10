// Edge Function del árbitro: expone el código determinístico para probarlo sin modelos.
// POST { caso_id, texto?, porcentajes? }
import { createClient } from 'npm:@supabase/supabase-js@2'
import { revisarCitas, veredicto, type Legajo } from '../_shared/arbitro.ts'
import { cors, json } from '../_shared/cors.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const { caso_id = 'caso-demo-1', texto, porcentajes } = await req.json().catch(() => ({}))
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: caso, error } = await db.from('casos').select('legajo').eq('id', caso_id).single()
  if (error || !caso) return json({ error: 'caso inexistente' }, 404)
  const legajo = caso.legajo as Legajo
  return json({
    citas: typeof texto === 'string' ? revisarCitas(texto, legajo) : null,
    veredicto: Array.isArray(porcentajes) ? veredicto(legajo, porcentajes) : null,
  })
})
