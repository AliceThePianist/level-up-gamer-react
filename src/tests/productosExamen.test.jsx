import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, test } from 'vitest'
import App from '../App'
import { iniciarSesion } from '../data/sesion'
import { registrarUsuario } from '../data/usuarios'
import { validarProducto } from '../utils/validarProducto'
import { claveAdministrador, correoAdministrador, productosApi } from './apiSimulada'

test('valida código, descripción opcional y stock crítico sin admitir negativos o decimales', () => {
  const producto = { codigo: 'ABC', nombre: 'Producto', descripcion: '', categoria: 'Accesorios', precio: '0', stock: '1', stockCritico: '0' }
  expect(validarProducto(producto)).toEqual({})
  expect(validarProducto({ ...producto, codigo: 'AB', descripcion: 'X'.repeat(501), stockCritico: '1.5' })).toMatchObject({ codigo: expect.any(String), descripcion: expect.any(String), stockCritico: expect.any(String) })
  expect(validarProducto({ ...producto, stockCritico: '-1' })).toHaveProperty('stockCritico')
})

test('crea un producto gratuito sin imagen ni descripción y evita códigos repetidos', async () => {
  const user = userEvent.setup()
  await iniciarSesion(correoAdministrador, claveAdministrador)
  render(<MemoryRouter initialEntries={['/admin/productos/nuevo']}><App /></MemoryRouter>)
  for (const [campo, valor] of Object.entries({ Código: 'FREE-001', Nombre: 'Producto gratuito', 'Precio CLP': '0', Stock: '2' })) {
    await user.type(screen.getByLabelText(campo, { exact: true }), valor)
  }
  await user.selectOptions(screen.getByLabelText('Categoría', { exact: true }), 'Accesorios')
  await user.clear(screen.getByLabelText('Stock crítico'))
  await user.type(screen.getByLabelText('Stock crítico'), '2')
  await user.click(screen.getByRole('button', { name: 'Guardar producto' }))
  expect(await screen.findByText('Producto agregado al catálogo.')).toBeInTheDocument()
  const creado = productosApi.find((producto) => producto.codigo === 'FREE-001')
  expect(creado).toMatchObject({ precio: 0, stock: 2, stockCritico: 2, imagen: '', descripcion: '' })
  await user.click(screen.getByRole('link', { name: 'Volver al listado' }))
  const fila = screen.getByText('Producto gratuito').closest('tr')
  expect(within(fila).getByText('Stock bajo')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Editar Producto gratuito' }))
  expect(await screen.findByLabelText('Código', { exact: true })).toHaveValue('FREE-001')
  await user.clear(screen.getByLabelText('Código', { exact: true }))
  await user.type(screen.getByLabelText('Código', { exact: true }), 'lug-1')
  await user.click(screen.getByRole('button', { name: 'Guardar producto' }))
  expect(await screen.findByText('El código de producto ya está registrado.')).toBeInTheDocument()
}, 20000)

test('pedido de un producto gratuito conserva total cero y descuenta stock', async () => {
  productosApi[0].precio = 0
  await registrarUsuario({ nombre: 'Cliente', apellido: 'Local', rut: '111111111', fechaNacimiento: '2000-01-01', correo: 'gratis@duoc.cl', contrasena: 'ClaveLocal123' })
  await iniciarSesion('gratis@duoc.cl', 'ClaveLocal123')
  const user = userEvent.setup()
  render(<MemoryRouter initialEntries={['/productos']}><App /></MemoryRouter>)
  const stock = productosApi[0].stock
  await user.click(await screen.findByRole('button', { name: 'Agregar Catan al carrito' }))
  await user.click(screen.getByRole('link', { name: 'Carrito (1)' }))
  await user.click(screen.getByRole('button', { name: 'Registrar pedido', exact: true }))
  expect(await screen.findByText('Pedido registrado')).toBeInTheDocument()
  expect(productosApi[0].stock).toBe(stock - 1)
  expect(screen.getByRole('link', { name: 'Carrito (0)' })).toBeInTheDocument()
  expect(screen.getAllByText('$0 CLP').length).toBeGreaterThan(0)
})
