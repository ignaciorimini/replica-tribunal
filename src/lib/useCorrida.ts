import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import type { Corrida, Mensaje } from './types'

/** Mensajes y estado de una corrida: carga lo guardado y escucha Realtime (con sondeo de respaldo). */
export function useCorrida(corridaId: string | null) {
  const [mensajes, setMensajes] = useState<Mensaje[]>([])
  const [corrida, setCorrida] = useState<Corrida | null>(null)

  useEffect(() => {
    setMensajes([])
    setCorrida(null)
    if (!corridaId) return
    let vivo = true
    const merge = (nuevos: Mensaje[]) =>
      setMensajes((prev) => {
        const m = new Map(prev.map((x) => [x.id, x]))
        nuevos.forEach((x) => m.set(x.id, x))
        return [...m.values()].sort((a, b) => a.id - b.id)
      })
    const cargar = async () => {
      const [{ data: ms }, { data: c }] = await Promise.all([
        supabase.from('mensajes').select('*').eq('corrida_id', corridaId).order('id'),
        supabase.from('corridas').select('*').eq('id', corridaId).maybeSingle(),
      ])
      if (!vivo) return
      if (ms) merge(ms as Mensaje[])
      if (c) setCorrida(c as Corrida)
      return c as Corrida | null
    }
    const canal = supabase
      .channel(`corrida-${corridaId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensajes', filter: `corrida_id=eq.${corridaId}` },
        (p) => merge([p.new as Mensaje]))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'corridas', filter: `id=eq.${corridaId}` },
        (p) => setCorrida(p.new as Corrida))
      .subscribe(() => cargar())
    // Respaldo por si Realtime pierde algo: sondeo hasta que termina.
    const t = setInterval(async () => {
      const c = await cargar()
      if (c && (c.estado === 'terminada' || c.estado === 'error')) clearInterval(t)
    }, 4000)
    cargar()
    return () => {
      vivo = false
      clearInterval(t)
      supabase.removeChannel(canal)
    }
  }, [corridaId])

  return { mensajes, corrida }
}

/** Cursor de reproducción: avanza sobre los mensajes a la velocidad elegida. */
export function useReproduccion(total: number, velocidadMs: number, clave: string | null) {
  const [cursor, setCursor] = useState(0)
  const [pausa, setPausa] = useState(false)
  const ref = useRef(cursor)
  ref.current = cursor
  useEffect(() => { setCursor(0); setPausa(false) }, [clave])
  useEffect(() => {
    if (pausa || cursor >= total) return
    const t = setTimeout(() => setCursor((c) => Math.min(total, c + 1)), cursor === 0 ? 250 : velocidadMs)
    return () => clearTimeout(t)
  }, [cursor, total, velocidadMs, pausa])
  return {
    cursor,
    reiniciar: () => { setCursor(0); setPausa(false) },
    alFinal: () => setCursor(total),
    pausa, setPausa,
  }
}

export const CASO = 'art-limpieza-muneca'

export async function lanzarCorrida(corrida_id: string, indice = 0, lote_id: string | null = null, control = false) {
  const { error } = await supabase.functions.invoke('juicio', { body: { corrida_id, indice, lote_id, control, caso_id: CASO } })
  if (error) throw error
}
