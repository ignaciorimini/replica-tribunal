import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { Persona } from './Persona'

type Modo = 'entrar' | 'registro'

export function Acceso() {
  const [modo, setModo] = useState<Modo>('entrar')
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [nombre, setNombre] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setCargando(true)
    setError(null)
    setAviso(null)
    if (modo === 'entrar') {
      const { error } = await supabase.auth.signInWithPassword({ email, password: clave })
      if (error) setError(traducir(error.message))
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password: clave, options: { data: { nombre } } })
      if (error) setError(traducir(error.message))
      else if (!data.session) setAviso('Te mandamos un mail para confirmar la cuenta. Después entrá con tu correo y contraseña.')
    }
    setCargando(false)
  }

  async function invitado() {
    setCargando(true)
    setError(null)
    const { error } = await supabase.auth.signInAnonymously()
    if (error) setError(traducir(error.message))
    setCargando(false)
  }

  return (
    <div className="acceso">
      <section className="acceso-lado">
        <div className="brand">
          <span className="mark" aria-hidden>R</span>
          <span className="name">Réplica</span>
        </div>
        <div>
          <h1 className="display acceso-titulo">Ensayá un juicio antes de llegar a la sala.</h1>
          <p className="lead">Cargá un caso, dejá que dos abogados de IA lo litiguen ante tres vocales, y mirá dónde caen los veredictos en veinte repeticiones. Un árbitro en código tacha toda cita que no esté en el expediente.</p>
        </div>
        <svg className="acceso-elenco" viewBox="-60 -60 560 120" aria-hidden>
          {['actora', 'juez_1', 'juez_2', 'juez_3', 'art'].map((id, i) => (
            <g key={id} transform={`translate(${i * 110} 0)`} className={`nodo tono-${id.startsWith('juez') ? 'judge' : id}`}>
              <Persona id={id} r={48} />
              <circle r={54} className="nodo-anillo" />
            </g>
          ))}
        </svg>
        <p className="disclaimer"><span className="pin" aria-hidden />Es un ensayo con supuestos, no una predicción.</p>
      </section>

      <section className="acceso-form-wrap">
        <form className="acceso-form" onSubmit={enviar}>
          <div className="seg acceso-seg" role="tablist">
            <button type="button" role="tab" aria-selected={modo === 'entrar'} className={modo === 'entrar' ? 'on' : ''} onClick={() => setModo('entrar')}>Iniciar sesión</button>
            <button type="button" role="tab" aria-selected={modo === 'registro'} className={modo === 'registro' ? 'on' : ''} onClick={() => setModo('registro')}>Crear cuenta</button>
          </div>
          <h2>{modo === 'entrar' ? 'Bienvenido de vuelta' : 'Creá tu cuenta'}</h2>
          <p className="muted small">{modo === 'entrar' ? 'Tus casos y corridas quedan guardados en tu cuenta.' : 'Cada caso que cargues es privado: sólo lo ves vos.'}</p>
          {modo === 'registro' && (
            <label className="campo">
              <span>Nombre</span>
              <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Cómo te llamamos" autoComplete="name" />
            </label>
          )}
          <label className="campo">
            <span>Correo</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vos@estudio.com" autoComplete="email" />
          </label>
          <label className="campo">
            <span>Contraseña</span>
            <input type="password" required minLength={6} value={clave} onChange={(e) => setClave(e.target.value)} placeholder="Mínimo 6 caracteres" autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} />
          </label>
          {error && <p className="error small" role="alert">{error}</p>}
          {aviso && <p className="ok small" role="status">{aviso}</p>}
          <button className="btn primario ancho" disabled={cargando}>{cargando ? 'Un momento…' : modo === 'entrar' ? 'Entrar' : 'Crear cuenta'}</button>
          <div className="separador"><span>o</span></div>
          <button type="button" className="btn ancho" onClick={invitado} disabled={cargando}>Probar sin cuenta</button>
          <p className="muted small centro">Sin cuenta ves los casos de demostración. Lo que cargues se pierde al cerrar sesión.</p>
        </form>
      </section>
    </div>
  )
}

function traducir(m: string) {
  if (/invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.'
  if (/already registered|already been registered/i.test(m)) return 'Ese correo ya tiene cuenta. Iniciá sesión.'
  if (/email not confirmed/i.test(m)) return 'Falta confirmar el correo. Revisá tu bandeja.'
  if (/password should be at least/i.test(m)) return 'La contraseña tiene que tener al menos 6 caracteres.'
  if (/rate limit/i.test(m)) return 'Demasiados intentos. Esperá un minuto.'
  return m
}
