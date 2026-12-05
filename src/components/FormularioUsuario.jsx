import { useState } from 'react'
import { Alert, Button, Col, Form, Row } from 'react-bootstrap'
import { ROLES, ROL_CLIENTE } from '../data/roles'
import { validarRegistro } from '../utils/validarRegistro'
import { normalizarRut } from '../utils/validarRut'

const inicial = { nombre: '', apellido: '', rut: '', fechaNacimiento: '', correo: '', contrasena: '', confirmacion: '', rol: ROL_CLIENTE }
const campos = [
  ['nombre', 'Nombre', 'text', 50], ['apellido', 'Apellido', 'text', 100],
  ['rut', 'RUT', 'text', 12], ['fechaNacimiento', 'Fecha de nacimiento', 'date'],
  ['correo', 'Correo electrónico', 'email', 100], ['contrasena', 'Contraseña', 'password'],
  ['confirmacion', 'Confirmar contraseña', 'password'],
]

export default function FormularioUsuario({ usuario, guardar }) {
  const [datos, setDatos] = useState({ ...inicial, ...usuario })
  const [errores, setErrores] = useState({})
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [guardando, setGuardando] = useState(false)
  const editando = !!usuario

  async function enviar(event) {
    event.preventDefault()
    if (guardando) return
    const problemas = editando ? {} : validarRegistro(datos)
    if (editando) {
      if (datos.nombre.trim().length < 3 || datos.nombre.trim().length > 50) problemas.nombre = 'Ingresa un nombre de 3 a 50 caracteres.'
      if (!datos.apellido.trim() || datos.apellido.trim().length > 100) problemas.apellido = 'Ingresa un apellido de hasta 100 caracteres.'
    }
    if (!ROLES.includes(datos.rol)) problemas.rol = 'Selecciona un rol válido.'
    setErrores(problemas)
    setMensaje('')
    setError('')
    if (Object.keys(problemas).length) return
    setGuardando(true)
    try {
      const perfil = { nombre: datos.nombre.trim(), apellido: datos.apellido.trim() }
      await guardar(editando ? { perfil, rol: datos.rol } : {
        usuario: { ...perfil, rut: normalizarRut(datos.rut), fechaNacimiento: datos.fechaNacimiento,
          correo: datos.correo.trim().toLowerCase(), contrasena: datos.contrasena }, rol: datos.rol,
      })
      if (!editando) setDatos(inicial)
      setMensaje(editando ? 'Usuario actualizado.' : 'Usuario creado.')
    } catch (error) {
      setError(error.message)
    } finally { setGuardando(false) }
  }

  return (
    <Form noValidate onSubmit={enviar} className="bg-white border rounded p-3">
      {mensaje && <Alert variant="success" role="status">{mensaje}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}
      {editando && <p className="text-secondary">Los datos de identificación y la contraseña se conservan.</p>}
      <Row className="g-3">
        {campos.filter(([nombre]) => !editando || !['contrasena', 'confirmacion'].includes(nombre)).map(([nombre, etiqueta, tipo, maxLength]) => (
          <Col md={6} key={nombre}><Form.Group controlId={`admin-usuario-${nombre}`}>
            <Form.Label>{etiqueta}</Form.Label>
            <Form.Control type={tipo} maxLength={maxLength} value={datos[nombre] || ''}
              readOnly={editando && ['rut', 'fechaNacimiento', 'correo'].includes(nombre)} disabled={guardando}
              autoComplete={tipo === 'password' ? 'new-password' : 'off'} required
              onChange={(event) => setDatos({ ...datos, [nombre]: event.target.value })}
              isInvalid={!!errores[nombre]} aria-describedby={`error-admin-${nombre}`} />
            <Form.Control.Feedback id={`error-admin-${nombre}`} type="invalid">{errores[nombre]}</Form.Control.Feedback>
          </Form.Group></Col>
        ))}
        <Col md={6}><Form.Group controlId="admin-usuario-rol">
          <Form.Label>Rol</Form.Label>
          <Form.Select value={datos.rol} disabled={guardando} onChange={(event) => setDatos({ ...datos, rol: event.target.value })} isInvalid={!!errores.rol}>
            {ROLES.map((rol) => <option key={rol}>{rol}</option>)}
          </Form.Select>
          <Form.Control.Feedback type="invalid">{errores.rol}</Form.Control.Feedback>
        </Form.Group></Col>
        <Col xs={12}><Button variant="success" type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar usuario'}</Button></Col>
      </Row>
    </Form>
  )
}
