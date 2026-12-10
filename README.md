# Réplica

> Un tribunal simulado donde dos abogados de IA con estrategia secreta litigan un caso laboral ante tres jueces de IA, con un árbitro en código que tacha lo que no tiene respaldo, repetido 20 veces para ver dónde caen los veredictos.

**Es un ensayo con supuestos, no una predicción.** El caso es ficticio, construido a partir de un expediente real anonimizado (nombres, empresas, lugares, fechas y montos cambiados).

Hecho en Supabase Builder Day (90 minutos).

## Cómo funciona

```
navegador (sesión anónima) ──POST──▶ Edge Function `juicio`
                                        │
  1. Alegatos     abogada actora ─┐     │  cada abogado lee SU estrategia con
                  abogado ART  ───┤     │  SET ROLE abogado_actora / abogado_art (RLS)
  2. Árbitro      revisa citas [H#]/[P#], tacha las inexistentes   (código)
  3. Réplicas     cada uno lee el alegato del otro y responde
  4. Árbitro      revisa las citas de las réplicas                 (código)
  5. Votos        3 jueces con perfil declarado → JSON (% y cita decisiva)
  6. Veredicto    mediana de los votos + fórmula de demostración   (código)
                                        │
        tablas mensajes / tachadas / corridas ──Realtime──▶ sala en vivo
```

- **Agentes**: una llamada a un modelo rápido por agente (`supabase/functions/_shared/llm.ts`). Proveedor, modelo y clave vienen de variables de entorno.
- **Árbitro** (`supabase/functions/_shared/arbitro.ts`): determinístico, nunca un modelo. Extrae `[H#]` y `[P#]`, tacha las que no existen en el legajo y calcula el monto con la **fórmula de demostración**: `53 × ingreso base × (65 / edad) × % incapacidad × 1,2`. Los agentes nunca calculan montos. También expuesto como Edge Function `arbitro` para probarlo solo.
- **Secretos**: la tabla `estrategias` no tiene políticas para `anon` ni `authenticated` (el navegador recibe *permission denied*). Cada abogado es un rol de Postgres (`abogado_actora`, `abogado_art`) con una política RLS que sólo le deja ver su fila. La función entra con `SET LOCAL ROLE` antes de leer.
- **Sesión**: cada visitante entra con inicio de sesión anónimo de Supabase; sólo ve sus corridas (RLS por `auth.uid()`).
- **Variación en las 20 corridas**: orden de los alegatos, orden de los vocales e intensidad de cada perfil (protector del trabajador, estricto con la prueba, promedio).

## Contra el "es lo que dice el prompt"

- **Grupo de control**: 6 corridas con los mismos jueces y el mismo expediente, pero sin abogados. La diferencia entre la mediana litigada y la de control es el efecto de los alegatos.
- **Resultado real oculto**: el desenlace real del expediente vive en una columna que la Edge Function nunca lee. Sólo la pantalla lo muestra, tapado hasta que se revela.
- **Voto por partes**: cada juez resuelve por separado incapacidad física, descuento por condición previa, daño psíquico, ponderación o rechazo formal; el total lo suma el código.
- **Prompts a la vista**: cada intervención guarda el prompt exacto (la estrategia secreta se reemplaza por un marcador).

## Pantallas

- **Sala**: escena SVG con abogados, vocales y el árbitro al centro. Cada mensaje ilumina al emisor, muestra un globo y una línea viaja al destinatario; una cita tachada hace parpadear al árbitro en rojo; los votos aparecen como fichas con el %. Línea de tiempo (alegato, réplica, voto, veredicto) y reproducción normal o rápida de lo guardado.
- **20 corridas**: grilla con el estado de cada una (clic para ver su sala), histogramas de % y de monto, mediana, rango y la cita que más pesó.

## Correrlo

Requisitos: Node 20+, una cuenta de Supabase y una clave de un proveedor de modelos.

```bash
npm install
npx supabase login
npx supabase link --project-ref <tu-ref>
npx supabase db push --remote            # esquema, RLS, roles y legajo ficticio
npx supabase config push --remote        # habilita el login anónimo
npx supabase functions deploy juicio arbitro --use-api
npx supabase secrets set LLM_API_KEY=... LLM_MODEL=claude-haiku-5-5
# opcional: LLM_PROVIDER=openai LLM_BASE_URL=https://... para APIs compatibles con OpenAI

cp .env.example .env.local               # VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY (publishable)
npm run dev
```

Deploy del front: importar el repo en Vercel con las dos variables `VITE_*`.

## Estructura

```
src/                      React + Vite
  components/Sala.tsx     escena SVG, globos, fichas, tachadas, timeline
  components/Lote.tsx     20 corridas, grilla, histogramas
  lib/useCorrida.ts       Realtime + reproducción
supabase/
  migrations/             esquema con RLS, roles por abogado, legajo ficticio
  functions/juicio/       orquestación de la corrida
  functions/arbitro/      árbitro expuesto como endpoint
  functions/_shared/      arbitro.ts (determinístico), llm.ts
```
