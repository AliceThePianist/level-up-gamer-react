import axios from 'axios'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from '../App'
import { iniciarSesion } from '../data/sesion'
import { claveAdministrador, correoAdministrador, crearUsuarioExistente } from './apiSimulada'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-04T12:00:00Z'))
})
afterEach(() => vi.useRealTimers())

async function abrir(ruta = '/productos', admin = false) {
  if (!admin) crearUsuarioExistente({ nombre: 'Cliente', apellido: 'Local', correo: 'cliente@gmail.com', contrasena: 'ClaveLocal123' })
  const sesion = await iniciarSesion(admin ? correoAdministrador : 'cliente@gmail.com', admin ? claveAdministrador : 'ClaveLocal123')
  let vista
  await act(async () => { vista = render(<MemoryRouter initialEntries={[ruta]}><App /></MemoryRouter>) })
  return { sesion, vista }
}

async function avanzar(milisegundos) {
  await act(async () => { await vi.advanceTimersByTimeAsync(milisegundos) })
}

function renovaciones() {
  return vi.mocked(axios.request).mock.calls.filter(([opciones]) => opciones.url === '/api/auth/renovar')
}

function interceptarRenovacion(responder) {
  const original = vi.mocked(axios.request).getMockImplementation()
  vi.mocked(axios.request).mockImplementation((opciones) => opciones.url === '/api/auth/renovar'
    ? responder(opciones) : original(opciones))
}

function respuestaRenovada(sesion, cambios = {}) {
  return { status: 200, data: { usuario: { id: sesion.id, nombre: sesion.nombre, rol: sesion.rol, descuento: sesion.descuento },
    token: 'token-renovado', expiraEn: 3600, ...cambios } }
}

test('renueva una vez, usa el nuevo Bearer y conserva la sesión al recargar', async () => {
  const { sesion, vista } = await abrir()
  await avanzar(59 * 60000)
  const renovada = JSON.parse(sessionStorage.getItem('usuarioSesion'))
  expect(renovaciones()).toHaveLength(1)
  expect(renovaciones()[0][0].headers.Authorization).toBe(`Bearer ${sesion.token}`)
  expect(renovada.token).not.toBe(sesion.token)
  expect(renovada.expiraEn).toBe(Date.now() + 3600000)
  expect(renovada).not.toHaveProperty('contrasena')
  expect(localStorage.getItem('usuarioSesion')).toBeNull()
  await act(async () => { fireEvent.click(screen.getByRole('link', { name: 'Mi cuenta', exact: true })) })
  expect(screen.getByText('Correo: cliente@gmail.com')).toBeInTheDocument()
  const consultas = vi.mocked(axios.request).mock.calls.filter(([opciones]) => opciones.url === '/api/usuarios/me')
  expect(consultas.at(-1)[0].headers.Authorization).toBe(`Bearer ${renovada.token}`)
  await avanzar(61000)
  expect(screen.getByText('Hola, Cliente')).toBeInTheDocument()
  vista.unmount()
  await act(async () => { render(<MemoryRouter><App /></MemoryRouter>) })
  expect(screen.getByText('Hola, Cliente')).toBeInTheDocument()
  expect(renovaciones()).toHaveLength(1)
})

test('el límite total del backend no provoca un bucle y cierra la sesión al vencer', async () => {
  const { sesion } = await abrir()
  interceptarRenovacion(() => Promise.resolve(respuestaRenovada(sesion, { expiraEn: 60 })))
  await avanzar(59 * 60000)
  await avanzar(59000)
  expect(renovaciones()).toHaveLength(1)
  expect(screen.getByText('Hola, Cliente')).toBeInTheDocument()
  await avanzar(1000)
  expect(sessionStorage.getItem('usuarioSesion')).toBeNull()
  expect(screen.getByText('Tu sesión terminó. Vuelve a iniciar sesión.')).toBeInTheDocument()
})

test.each([401, 500, 'sin conexión'])('maneja la renovación con %s sin repetir solicitudes', async (resultado) => {
  await abrir()
  interceptarRenovacion(() => Promise.reject(resultado === 'sin conexión' ? new TypeError('Sin conexión')
    : new axios.AxiosError('Error', undefined, undefined, undefined, { status: resultado })))
  await avanzar(59 * 60000)
  if (resultado === 401) {
    expect(sessionStorage.getItem('usuarioSesion')).toBeNull()
    expect(screen.getByText('Tu sesión terminó. Vuelve a iniciar sesión.')).toBeInTheDocument()
  } else {
    expect(screen.getByText('Hola, Cliente')).toBeInTheDocument()
    expect(screen.getByText(/No se pudo renovar la sesión/)).toBeInTheDocument()
    expect(sessionStorage.getItem('usuarioSesion')).not.toBeNull()
  }
  await avanzar(60000)
  expect(renovaciones()).toHaveLength(1)
  expect(sessionStorage.getItem('usuarioSesion')).toBeNull()
  expect(screen.queryByText('Hola, Cliente')).not.toBeInTheDocument()
})

test('una renovación tardía no restaura una sesión cerrada', async () => {
  const { sesion } = await abrir()
  let resolver
  interceptarRenovacion(() => new Promise((resolve) => { resolver = resolve }))
  await avanzar(59 * 60000)
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión', exact: true }))
  await act(async () => { resolver(respuestaRenovada(sesion)) })
  expect(sessionStorage.getItem('usuarioSesion')).toBeNull()
  expect(screen.queryByText('Hola, Cliente')).not.toBeInTheDocument()
  expect(renovaciones()).toHaveLength(1)
})

test('una respuesta antigua no sobrescribe otra cuenta que acaba de iniciar sesión', async () => {
  const { sesion } = await abrir('/login')
  crearUsuarioExistente({ nombre: 'Otra cuenta', correo: 'otra@gmail.com', contrasena: 'OtraClave123' })
  let resolver
  interceptarRenovacion(() => new Promise((resolve) => { resolver = resolve }))
  await avanzar(59 * 60000)
  fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'otra@gmail.com' } })
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'OtraClave123' } })
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Ingresar' })) })
  const nueva = sessionStorage.getItem('usuarioSesion')
  await act(async () => { resolver(respuestaRenovada(sesion)) })
  expect(sessionStorage.getItem('usuarioSesion')).toBe(nueva)
  expect(screen.getByText('Hola, Otra cuenta')).toBeInTheDocument()
})

test('renovar no borra el formulario administrativo que se está completando', async () => {
  await abrir('/admin/productos/nuevo', true)
  fireEvent.change(screen.getByLabelText('Nombre', { exact: true }), { target: { value: 'Producto sin guardar' } })
  await avanzar(59 * 60000)
  expect(screen.getByLabelText('Nombre', { exact: true })).toHaveValue('Producto sin guardar')
  expect(screen.getByRole('link', { name: 'Administración', exact: true })).toBeInTheDocument()
  expect(renovaciones()).toHaveLength(1)
})

test('actualiza la navegación con el rol devuelto por el servidor', async () => {
  const { sesion } = await abrir()
  interceptarRenovacion(() => Promise.resolve(respuestaRenovada(sesion, {
    usuario: { id: sesion.id, nombre: 'Cliente', rol: 'ADMINISTRADOR', descuento: 0 },
  })))
  expect(screen.queryByRole('link', { name: 'Administración', exact: true })).not.toBeInTheDocument()
  await avanzar(59 * 60000)
  expect(screen.getByRole('link', { name: 'Administración', exact: true })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Mis pedidos', exact: true })).not.toBeInTheDocument()
})

test('una compra iniciada antes de renovar conserva su confirmación y vacía el carrito', async () => {
  localStorage.setItem('levelup-carrito', JSON.stringify([{ id: 1, cantidad: 1 }]))
  await abrir('/carrito')
  const original = vi.mocked(axios.request).getMockImplementation()
  let terminarPedido
  vi.mocked(axios.request).mockImplementation((opciones) => opciones.url === '/api/pedidos' && opciones.method === 'POST'
    ? new Promise((resolve) => { terminarPedido = () => resolve(original(opciones)) }) : original(opciones))
  fireEvent.click(screen.getByRole('button', { name: 'Registrar pedido', exact: true }))
  await avanzar(59 * 60000)
  await act(async () => { terminarPedido() })
  expect(screen.getByText('Pedido registrado')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Carrito (0)' })).toBeInTheDocument()
  expect(JSON.parse(localStorage.getItem('levelup-carrito'))).toEqual([])
})

test('un perfil guardado durante la renovación no restaura el token anterior', async () => {
  await abrir('/mi-cuenta')
  const original = vi.mocked(axios.request).getMockImplementation()
  let terminarPerfil
  vi.mocked(axios.request).mockImplementation((opciones) => opciones.url === '/api/usuarios/me' && opciones.method === 'PUT'
    ? new Promise((resolve) => { terminarPerfil = () => resolve(original(opciones)) }) : original(opciones))
  fireEvent.change(screen.getByLabelText('Nombre', { exact: true }), { target: { value: 'Nombre nuevo' } })
  fireEvent.click(screen.getByRole('button', { name: 'Guardar datos' }))
  await avanzar(59 * 60000)
  const renovada = JSON.parse(sessionStorage.getItem('usuarioSesion'))
  await act(async () => { terminarPerfil() })
  expect(JSON.parse(sessionStorage.getItem('usuarioSesion'))).toMatchObject({ token: renovada.token, expiraEn: renovada.expiraEn, nombre: 'Nombre nuevo' })
  expect(screen.getByText('Hola, Nombre nuevo')).toBeInTheDocument()
})

test('una renovación iniciada antes de guardar el perfil conserva los datos más recientes', async () => {
  const { sesion, vista } = await abrir('/mi-cuenta')
  const original = vi.mocked(axios.request).getMockImplementation()
  let terminarRenovacion
  let tokenRenovado
  interceptarRenovacion(async (opciones) => {
    const respuestaAnterior = await original(opciones)
    tokenRenovado = respuestaAnterior.data.token
    return new Promise((resolve) => { terminarRenovacion = () => resolve(respuestaAnterior) })
  })
  await avanzar(59 * 60000)
  fireEvent.change(screen.getByLabelText('Nombre', { exact: true }), { target: { value: 'Nombre actualizado' } })
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Guardar datos' })) })
  expect(screen.getByText('Hola, Nombre actualizado')).toBeInTheDocument()
  await act(async () => { terminarRenovacion() })
  expect(screen.getByText('Hola, Nombre actualizado')).toBeInTheDocument()
  expect(JSON.parse(sessionStorage.getItem('usuarioSesion'))).toMatchObject({
    nombre: 'Nombre actualizado', rol: sesion.rol, descuento: sesion.descuento,
    token: tokenRenovado, expiraEn: Date.now() + 3600000,
  })
  expect(tokenRenovado).not.toBe(sesion.token)
  expect(renovaciones()).toHaveLength(1)
  vista.unmount()
  await act(async () => { render(<MemoryRouter initialEntries={['/mi-cuenta']}><App /></MemoryRouter>) })
  expect(screen.getByText('Hola, Nombre actualizado')).toBeInTheDocument()
  expect(screen.getByLabelText('Nombre', { exact: true })).toHaveValue('Nombre actualizado')
})

test('una renovación con otro usuario cierra la sesión sin guardar su token', async () => {
  const { sesion } = await abrir()
  interceptarRenovacion(() => Promise.resolve(respuestaRenovada(sesion, {
    usuario: { id: sesion.id + 1, nombre: 'Otro', rol: 'CLIENTE', descuento: 0 },
  })))
  await avanzar(59 * 60000)
  expect(sessionStorage.getItem('usuarioSesion')).toBeNull()
  expect(screen.queryByText('Hola, Otro')).not.toBeInTheDocument()
})
