import { useState } from 'react'
import { Alert, Button, Card, Col, Container, Form, Row } from 'react-bootstrap'
import { validarRegistro } from '../utils/validarRegistro'
import { registrarUsuario } from '../data/usuarios'

const formularioInicial = {
  nombre: '', apellido: '', rut: '', fechaNacimiento: '', correo: '', contrasena: '', confirmacion: '',
}

const campos = [
  { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'text', maxLength: 50 },
  { nombre: 'apellido', etiqueta: 'Apellido', tipo: 'text', maxLength: 100 },
  { nombre: 'rut', etiqueta: 'RUT', tipo: 'text', maxLength: 12 },
  { nombre: 'fechaNacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'date' },
  { nombre: 'correo', etiqueta: 'Correo electrónico', tipo: 'email', maxLength: 100 },
  { nombre: 'contrasena', etiqueta: 'Contraseña', tipo: 'password' },
  { nombre: 'confirmacion', etiqueta: 'Confirmar contraseña', tipo: 'password' },
]

function Registro() {
  const [formulario, setFormulario] = useState(formularioInicial)
  const [errores, setErrores] = useState({})
  const [mensaje, setMensaje] = useState('')
  const [errorGuardado, setErrorGuardado] = useState('')
  const [enviando, setEnviando] = useState(false)

  function manejarCambio(event) {
    const { name, value } = event.target
    setFormulario({ ...formulario, [name]: value })
    setErrores({ ...errores, [name]: '' })
    setMensaje('')
    setErrorGuardado('')
  }

  async function registrar(event) {
    event.preventDefault()
    if (enviando) return
    setMensaje('')
    setErrorGuardado('')
    const nuevosErrores = validarRegistro(formulario)
    setErrores(nuevosErrores)
    if (Object.keys(nuevosErrores).length > 0) return
    setEnviando(true)
    try {
      const usuario = await registrarUsuario(formulario)
      setMensaje(usuario.descuento === 20
        ? 'Tu cuenta está lista. Inicia sesión para aplicar el 20% de descuento Duoc en el carrito.'
        : 'Tu cuenta está lista. Ya puedes iniciar sesión.')
      setFormulario(formularioInicial)
    } catch (error) {
      if (error.status === 409) setErrores({ correo: 'Este correo ya está registrado.' })
      else setErrorGuardado(error.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main id="contenido" tabIndex={-1} className="seccion fondo-suave">
      <Container>
        <Row className="justify-content-center">
          <Col lg={8}>
            <Card className="shadow-sm">
              <Card.Body className="p-4">
                <p className="etiqueta">COMUNIDAD LEVEL-UP GAMER</p>
                <h1>Registro de usuarios</h1>
                <p>Completa todos los campos. Debes tener al menos 18 años.</p>
                {mensaje && <Alert variant="success" role="status">{mensaje}</Alert>}
                {errorGuardado && <Alert variant="danger">{errorGuardado}</Alert>}
                {Object.values(errores).some(Boolean) && <Alert variant="danger">Revisa los campos indicados antes de continuar.</Alert>}
                <Form noValidate onSubmit={registrar}>
                  <Row className="g-3">
                    {campos.map((campo) => (
                      <Col md={campo.nombre === 'correo' ? 12 : 6} key={campo.nombre}>
                        <Form.Group controlId={`registro-${campo.nombre}`}>
                          <Form.Label>{campo.etiqueta}</Form.Label>
                          <Form.Control
                            name={campo.nombre}
                            type={campo.tipo}
                            maxLength={campo.maxLength}
                            placeholder={campo.nombre === 'rut' ? 'Ej.: 123456785' : undefined}
                            value={formulario[campo.nombre]}
                            onChange={manejarCambio}
                            isInvalid={!!errores[campo.nombre]}
                            aria-describedby={`ayuda-${campo.nombre}`}
                            autoComplete={campo.tipo === 'password' ? 'new-password' : 'off'}
                            required
                          />
                          <Form.Control.Feedback type="invalid" id={`ayuda-${campo.nombre}`}>{errores[campo.nombre]}</Form.Control.Feedback>
                        </Form.Group>
                      </Col>
                    ))}
                    <Col xs={12}>
                      <p className="text-secondary small">
                      Las cuentas @duoc.cl reciben el beneficio del 20% al iniciar sesión
                      y registrar un pedido.
                      </p>
                      <Button type="submit" variant="success" className="w-100" disabled={enviando}>{enviando ? 'Registrando…' : 'Registrarme'}</Button>
                    </Col>
                  </Row>
                </Form>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </main>
  )
}

export default Registro
