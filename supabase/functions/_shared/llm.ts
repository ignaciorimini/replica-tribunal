// Una llamada a un modelo rápido. Proveedor, modelo y clave vienen de variables de entorno:
//   LLM_PROVIDER = anthropic (default) | openai   (openai = cualquier API compatible con chat/completions)
//   LLM_MODEL    = p. ej. claude-haiku-5-5
//   LLM_API_KEY  = clave del proveedor (secreto de Supabase, nunca en el repo)
//   LLM_BASE_URL = opcional, para APIs compatibles con OpenAI

const PROVIDER = (Deno.env.get('LLM_PROVIDER') ?? 'anthropic').toLowerCase()
const MODEL = Deno.env.get('LLM_MODEL') ?? 'claude-haiku-5-5'
const KEY = Deno.env.get('LLM_API_KEY') ?? ''
const BASE = Deno.env.get('LLM_BASE_URL') ?? 'https://api.openai.com/v1'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function llm(system: string, user: string, maxTokens = 600, temperature = 0.9): Promise<string> {
  if (!KEY) throw new Error('Falta LLM_API_KEY en los secretos de la Edge Function')
  let lastErr = ''
  for (let intento = 0; intento < 6; intento++) {
    const res = PROVIDER === 'anthropic'
      ? await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'x-api-key': KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
          // Haiku 5.5 piensa por defecto: lo apagamos (permitido con effort ≤ high) para que todo el presupuesto sea texto.
          body: JSON.stringify({
            model: MODEL, max_tokens: maxTokens + 1000, system,
            thinking: { type: 'disabled' }, output_config: { effort: 'low' },
            messages: [{ role: 'user', content: user }],
          }),
        })
      : await fetch(`${BASE}/chat/completions`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${KEY}`, 'content-type': 'application/json' },
          body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, temperature, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }),
        })
    if (res.ok) {
      const j = await res.json()
      const texto = PROVIDER === 'anthropic'
        ? (j.content ?? []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('').trim()
        : String(j.choices?.[0]?.message?.content ?? '').trim()
      if (texto) return texto
      lastErr = `respuesta sin texto (stop_reason=${j.stop_reason ?? j.choices?.[0]?.finish_reason}, bloques=${(j.content ?? []).map((b: { type: string }) => b.type).join(',')})`
      if (j.stop_reason === 'refusal') break
      continue
    }
    lastErr = `${res.status} ${(await res.text()).slice(0, 300)}`
    if (res.status === 429 || res.status >= 500) {
      await sleep(Math.min(20000, 1200 * 1.8 ** intento) + Math.random() * 800)
      continue
    }
    break
  }
  throw new Error(`Modelo falló: ${lastErr}`)
}

/** Extrae el primer objeto JSON de una respuesta. */
export function parseJson<T>(texto: string): T {
  const inicio = texto.indexOf('{')
  const fin = texto.lastIndexOf('}')
  if (inicio < 0 || fin < inicio) throw new Error('La respuesta no trae JSON')
  return JSON.parse(texto.slice(inicio, fin + 1)) as T
}
