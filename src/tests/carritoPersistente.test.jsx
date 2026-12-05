import axios from 'axios'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import App from '../App'
import { CLAVE_CARRITO, leerCarrito, guardarCarrito } from '../data/carrito'
import { productosApi } from './apiSimulada'
import { iniciarSesion } from '../data/sesion'
import { registrarUsuario } from '../data/usuarios'

const avisoAlmacenamiento = 'No se pudo guardar el carrito en este navegador. Podría perderse al recargar la página.'

function abrir() {
  return render(<MemoryRouter initialEntries={['/carrito']}><App /></MemoryRouter>)
}

test.each(['{', 'null', '{}', '"texto"'])('un carrito ilegible %s no impide abrir la tienda', (valor) => {
  localStorage.setItem(CLAVE_CARRITO, valor)
  expect(leerCarrito()).toEqual([])
})

test('descarta cantidades inválidas, duplicados y campos ajenos al carrito', () => {
  localStorage.setItem(CLAVE_CARRITO, JSON.stringify([
    { id: 1, cantidad: 2, precio: 1, token: 'dato-ajeno', nombre: 'Manipulado' },
    { id: 1, cantidad: 99 }, { id: 2, cantidad: -1 }, { id: 3, cantidad: 0.5 },
    { id: '4', cantidad: 1 }, { id: 0, cantidad: 1 }, null,
    { id: 5, cantidad: Number.MAX_SAFE_INTEGER + 1 },
  ]))
  expect(leerCarrito()).toEqual([{ id: 1, cantidad: 2 }])
  guardarCarrito(leerCarrito())
  expect(JSON.parse(localStorage.getItem(CLAVE_CARRITO))).toEqual([{ id: 1, cantidad: 2 }])
})

test('conserva cantidades tras recargar y obtiene precio y stock actuales de la API', async () => {
  const user = userEvent.setup()
  localStorage.setItem(CLAVE_CARRITO, JSON.stringify([{ id: 1, cantidad: 2, precio: 1 }]))
  const vista = abrir()
  expect(await screen.findByText('Cantidad: 2')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Aumentar cantidad de Catan' }))
  expect(JSON.parse(localStorage.getItem(CLAVE_CARRITO))).toEqual([{ id: 1, cantidad: 3 }])
  vista.unmount()
  productosApi[0].precio = 1000
  productosApi[0].stock = 2
  abrir()
  expect(await screen.findByText('Subtotal: $2.000 CLP')).toBeInTheDocument()
  expect(screen.getByText('Cantidad: 2')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Aumentar cantidad de Catan' })).toBeDisabled()
  await waitFor(() => expect(leerCarrito()).toEqual([{ id: 1, cantidad: 2 }]))
  await user.click(screen.getByRole('button', { name: 'Eliminar Catan del carrito' }))
  expect(leerCarrito()).toEqual([])
})

test('retira productos inexistentes o sin stock del carrito recuperado', async () => {
  productosApi[0].stock = 0
  localStorage.setItem(CLAVE_CARRITO, JSON.stringify([{ id: 1, cantidad: 2 }, { id: 999, cantidad: 1 }]))
  abrir()
  expect(await screen.findByText(/Tu carrito está vacío/)).toBeInTheDocument()
  await waitFor(() => expect(leerCarrito()).toEqual([]))
})

test('un fallo al cargar el catálogo conserva lo almacenado y bloquea el pedido hasta reintentar', async () => {
  const user = userEvent.setup()
  await registrarUsuario({ nombre: 'Cliente', apellido: 'Local', rut: '11111111-1', fechaNacimiento: '2000-01-01', correo: 'carrito@gmail.com', contrasena: 'ClaveDePrueba' })
  await iniciarSesion('carrito@gmail.com', 'ClaveDePrueba')
  localStorage.setItem(CLAVE_CARRITO, '[{"id":1,"cantidad":2}]')
  vi.mocked(axios.request).mockRejectedValueOnce(new TypeError('Sin conexión'))
  abrir()
  expect(await screen.findByText(/No se pudo cargar el catálogo/)).toBeInTheDocument()
  expect(leerCarrito()).toEqual([{ id: 1, cantidad: 2 }])
  expect(screen.getByRole('button', { name: 'Registrar pedido', exact: true })).toBeDisabled()
  productosApi[0].stock = 1
  await user.click(screen.getByRole('button', { name: 'Reintentar' }))
  expect(await screen.findByText('Cantidad: 1')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Registrar pedido', exact: true })).toBeEnabled()
  await user.click(screen.getByRole('button', { name: 'Registrar pedido', exact: true }))
  expect(await screen.findByText('Pedido registrado')).toBeInTheDocument()
  expect(leerCarrito()).toEqual([])
})

test.each(['QuotaExceededError', 'SecurityError'])('el carrito sigue funcionando en memoria y avisa una sola vez ante %s', async (tipoError) => {
  const user = userEvent.setup()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Almacenamiento no disponible', tipoError) })
  render(<MemoryRouter initialEntries={['/productos']}><App /></MemoryRouter>)
  await user.click(await screen.findByRole('button', { name: 'Agregar Catan al carrito' }))
  expect(screen.getByRole('link', { name: 'Carrito (1)' })).toBeInTheDocument()
  expect(guardarCarrito([{ id: 1, cantidad: 1 }])).toBe(false)
  const aviso = screen.getByText(avisoAlmacenamiento)
  expect(aviso).toHaveAttribute('role', 'status')
  await user.click(screen.getByRole('button', { name: 'Agregar Catan al carrito' }))
  await user.click(screen.getByRole('link', { name: 'Carrito (2)' }))
  expect(screen.getByText('Cantidad: 2')).toBeInTheDocument()
  expect(screen.getAllByText(avisoAlmacenamiento)).toHaveLength(1)
  expect(screen.getByText(avisoAlmacenamiento)).toBe(aviso)
})

test('no muestra avisos de almacenamiento cuando el carrito se guarda correctamente', async () => {
  const user = userEvent.setup()
  render(<MemoryRouter initialEntries={['/productos']}><App /></MemoryRouter>)
  await user.click(await screen.findByRole('button', { name: 'Agregar Catan al carrito' }))
  expect(leerCarrito()).toEqual([{ id: 1, cantidad: 1 }])
  expect(screen.queryByText(avisoAlmacenamiento)).not.toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: 'Carrito (1)' }))
  expect(screen.queryByText(avisoAlmacenamiento)).not.toBeInTheDocument()
})

test('retira el aviso y guarda todo el carrito cuando se recupera el almacenamiento', async () => {
  const user = userEvent.setup()
  const escritura = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Sin espacio', 'QuotaExceededError') })
  const vista = render(<MemoryRouter initialEntries={['/productos']}><App /></MemoryRouter>)
  await user.click(await screen.findByRole('button', { name: 'Agregar Catan al carrito' }))
  expect(screen.getByText(avisoAlmacenamiento)).toBeInTheDocument()
  expect(leerCarrito()).toEqual([])
  escritura.mockRestore()
  await user.click(screen.getByRole('button', { name: 'Agregar Catan al carrito' }))
  expect(leerCarrito()).toEqual([{ id: 1, cantidad: 2 }])
  expect(screen.queryByText(avisoAlmacenamiento)).not.toBeInTheDocument()
  vista.unmount()
  abrir()
  expect(await screen.findByText('Cantidad: 2')).toBeInTheDocument()
  expect(screen.queryByText(avisoAlmacenamiento)).not.toBeInTheDocument()
})
