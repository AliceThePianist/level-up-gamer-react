import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, test } from 'vitest'
import App from '../App'
import { productosApi } from './apiSimulada'

function abrir(ruta) { return render(<MemoryRouter initialEntries={[ruta]}><App /></MemoryRouter>) }

test.each([['/nosotros', 'Nosotros'], ['/contacto', 'Contacto'], ['/blog', 'Blog Level-Up Gamer']])('muestra el contenido de %s', async (ruta, titulo) => {
  abrir(ruta)
  expect(await screen.findByRole('heading', { level: 1, name: titulo })).toBeInTheDocument()
  expect(screen.queryByText(/nuestro futuro blog/)).not.toBeInTheDocument()
})

test('ambos artículos tienen contenido completo y navegación de regreso', async () => {
  const user = userEvent.setup()
  abrir('/blog')
  await user.click(screen.getByRole('link', { name: 'Leer Cómo elegir tu primer computador gamer' }))
  expect(screen.getByRole('heading', { name: 'Comprueba los componentes' })).toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: 'Volver al blog' }))
  await user.click(screen.getByRole('link', { name: 'Leer Consejos para mejorar tu espacio de juego' }))
  expect(screen.getByRole('heading', { name: 'Distribuye por frecuencia de uso' })).toBeInTheDocument()
})

test('categorías navega al catálogo filtrado y permite cambiar la selección', async () => {
  const user = userEvent.setup()
  abrir('/categorias')
  await user.click(screen.getByRole('link', { name: 'Ver Consolas' }))
  expect(await screen.findByRole('heading', { name: 'PlayStation 5', exact: true })).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Catan', exact: true })).not.toBeInTheDocument()
  await user.selectOptions(screen.getByLabelText('Categoría', { exact: true }), 'Juegos de Mesa')
  expect(screen.getByRole('heading', { name: 'Catan', exact: true })).toBeInTheDocument()
})

test('ofertas solo incluye productos gratuitos con stock sin inventar descuentos', async () => {
  productosApi[0].precio = 0
  productosApi[1].precio = 0
  productosApi[1].stock = 0
  abrir('/ofertas')
  expect(await screen.findByRole('heading', { name: 'Catan', exact: true })).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: /Agregar .* al carrito/ })).toHaveLength(1)
})

test('contacto abre el correo sin mostrar confirmaciones de mensajes enviados', () => {
  abrir('/contacto')
  expect(screen.getByRole('button', { name: 'Abrir correo' })).toHaveAttribute('href', 'mailto:contacto@levelupgamer.cl?subject=Consulta%20Level-Up%20Gamer')
  expect(screen.queryByText(/Mensaje enviado/)).not.toBeInTheDocument()
})

test('un artículo inexistente informa sin romper la tienda', () => {
  abrir('/blog/no-existe')
  expect(screen.getByRole('heading', { name: 'Artículo no encontrado' })).toBeInTheDocument()
})
