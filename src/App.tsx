import { useEffect, useState } from 'react'
import { supabase, useSesion } from './lib/supabase'
import { Acceso } from './components/Acceso'
import { Casos } from './components/Casos'
import { NuevoCaso } from './components/NuevoCaso'
import { CasoVista } from './components/CasoVista'

// Rutas mínimas con el hash: #/ (casos), #/nuevo, #/caso/<id>
function useRuta() {
  const [ruta, setRuta] = useState(() => location.hash.slice(1) || '/')
  useEffect(() => {
    const f = () => setRuta(location.hash.slice(1) || '/')
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  return [ruta, (r: string) => { location.hash = r; window.scrollTo({ top: 0 }) }] as const
}

export default function App() {
  const sesion = useSesion()
  const [ruta, ir] = useRuta()

  if (sesion === undefined) return <div className="cargando-app" aria-busy />
  if (!sesion) return <Acceso />

  const u = sesion.user
  const quien = u.is_anonymous ? 'Invitado' : (u.user_metadata?.nombre as string) || u.email || 'Tu cuenta'
  const casoId = ruta.startsWith('/caso/') ? decodeURIComponent(ruta.slice(6)) : null

  return (
    <div className="shell">
      <header className="top">
        <button className="brand brand-btn" onClick={() => ir('/')}>
          <span className="mark" aria-hidden>R</span>
          <span className="name">Réplica</span>
        </button>
        <div className="top-der">
          <p className="disclaimer"><span className="pin" aria-hidden />Es un ensayo con supuestos, no una predicción.</p>
          <div className="usuario">
            <span className="avatar" aria-hidden>{quien.slice(0, 1).toUpperCase()}</span>
            <span className="small">{quien}</span>
            <button className="btn chico" onClick={() => { supabase.auth.signOut(); ir('/') }}>Salir</button>
          </div>
        </div>
      </header>
      <main className="page">
        {casoId ? (
          <CasoVista key={casoId} casoId={casoId} onVolver={() => ir('/')} />
        ) : ruta === '/nuevo' ? (
          <NuevoCaso onListo={(id) => ir('/caso/' + encodeURIComponent(id))} onCancelar={() => ir('/')} />
        ) : (
          <Casos usuario={u.is_anonymous ? 'esta sesión de invitado' : 'vos'} onAbrir={(id) => ir('/caso/' + encodeURIComponent(id))} onNuevo={() => ir('/nuevo')} />
        )}
      </main>
      <footer className="pie">
        <span>Réplica · Supabase Builder Day</span>
        <span>Casos ficticios o anonimizados. Fórmula de demostración, sin intereses ni actualización.</span>
      </footer>
    </div>
  )
}
