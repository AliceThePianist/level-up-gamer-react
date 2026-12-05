import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, test } from 'vitest'
import App from '../App'
import { iniciarSesion } from '../data/sesion'
import { crearUsuarioExistente, pedidosApi } from './apiSimulada'

async function abrir(ruta) {
  crearUsuarioExistente({ nombre: 'Vendedor', correo: 'vendedor@gmail.com', contrasena: 'ClaveLocal123', rol: 'VENDEDOR' })
  await iniciarSesion('vendedor@gmail.com', 'ClaveLocal123')
  return render(<MemoryRouter initialEntries={[ruta]}><App /></MemoryRouter>)
}

test('vendedor consulta productos y detalles sin acciones de compra ni mantenimiento', async () => {
  const user = userEvent.setup()
  const vista = await abrir('/admin/productos')
  expect(await screen.findByRole('heading', { name: 'Consultar productos' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Nuevo producto' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Editar Catan' })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Carrito/ })).not.toBeInTheDocument()
  await user.click(screen.getAllByRole('link', { name: 'Ver detalle', exact: true })[0])
  expect(await screen.findByRole('heading', { name: 'Catan', exact: true })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Agregar Catan al carrito' })).not.toBeInTheDocument()
  vista.unmount()
  await abrir('/admin/productos')
  expect(screen.getByText('Hola, Vendedor')).toBeInTheDocument()
})

test.each(['/admin/productos/nuevo', '/admin/productos/1/editar', '/admin/resumen', '/admin/usuarios'])('vendedor no accede directamente a %s', async (ruta) => {
  await abrir(ruta)
  expect(screen.getByText('Esta función está reservada al administrador.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Guardar producto' })).not.toBeInTheDocument()
})

test('vendedor consulta pedidos de otros clientes sin cambiar su estado', async () => {
  pedidosApi.push({ id: 1, fecha: '2026-12-05T10:00:00Z', estado: 'PENDIENTE', total: 1000, subtotal: 1000,
    descuento: 0, cliente: { id: 99, nombre: 'Otro', apellido: 'Cliente' }, detalles: [] })
  const user = userEvent.setup()
  await abrir('/admin/pedidos')
  await user.click(await screen.findByRole('link', { name: 'Ver pedido #1' }))
  expect(await screen.findByRole('heading', { name: 'Pedido #1' })).toBeInTheDocument()
  expect(screen.getByText('Cliente: Otro Cliente')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Actualizar estado' })).not.toBeInTheDocument()
})

test('el vendedor no puede editar el perfil mediante una URL directa', async () => {
  await abrir('/mi-cuenta')
  expect(screen.getByText('Tu cuenta solo permite consultar productos y pedidos.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Guardar datos' })).not.toBeInTheDocument()
})
