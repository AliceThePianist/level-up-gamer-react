import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, test } from 'vitest'
import App from '../App'
import { iniciarSesion } from '../data/sesion'
import { claveAdministrador, correoAdministrador, crearUsuarioExistente } from './apiSimulada'

async function abrir(ruta = '/admin/usuarios', rol = 'ADMINISTRADOR') {
  if (rol === 'ADMINISTRADOR') await iniciarSesion(correoAdministrador, claveAdministrador)
  else {
    crearUsuarioExistente({ correo: 'cliente@gmail.com', nombre: 'Cliente', rol, contrasena: 'ClaveLocal123' })
    await iniciarSesion('cliente@gmail.com', 'ClaveLocal123')
  }
  return render(<MemoryRouter initialEntries={[ruta]}><App /></MemoryRouter>)
}

test.each(['CLIENTE', 'VENDEDOR'])('%s no accede al mantenedor de usuarios', async (rol) => {
  await abrir('/admin/usuarios', rol)
  expect(screen.queryByRole('heading', { name: 'Administrar usuarios' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Nuevo usuario' })).not.toBeInTheDocument()
})

test('administrador crea y edita un vendedor conservando su identificación', async () => {
  const user = userEvent.setup()
  await abrir()
  await user.click(screen.getByRole('button', { name: 'Nuevo usuario' }))
  for (const [campo, valor] of Object.entries({ Nombre: 'Vendedor nuevo', Apellido: 'Local', RUT: '123456785',
    'Correo electrónico': 'nuevo@gmail.com', Contraseña: 'ClaveLocal123', 'Confirmar contraseña': 'ClaveLocal123' })) {
    await user.type(screen.getByLabelText(campo, { exact: true }), valor)
  }
  fireEvent.change(screen.getByLabelText('Fecha de nacimiento'), { target: { value: '2000-01-01' } })
  await user.selectOptions(screen.getByLabelText('Rol'), 'VENDEDOR')
  await user.click(screen.getByRole('button', { name: 'Guardar usuario' }))
  expect(await screen.findByText('Usuario creado.')).toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: 'Volver a usuarios' }))
  await user.click(await screen.findByRole('link', { name: 'Editar Vendedor nuevo' }))
  expect(await screen.findByLabelText('Correo electrónico')).toHaveAttribute('readonly')
  expect(screen.getByLabelText('Correo electrónico')).toHaveValue('nuevo@gmail.com')
  await user.clear(screen.getByLabelText('Nombre', { exact: true }))
  await user.type(screen.getByLabelText('Nombre', { exact: true }), 'Cliente actualizado')
  await user.selectOptions(screen.getByLabelText('Rol'), 'CLIENTE')
  await user.click(screen.getByRole('button', { name: 'Guardar usuario' }))
  expect(await screen.findByText('Usuario actualizado.')).toBeInTheDocument()
  expect(await iniciarSesion('nuevo@gmail.com', 'ClaveLocal123')).toMatchObject({ nombre: 'Cliente actualizado', rol: 'CLIENTE' })
}, 20000)

test('no permite degradar al último administrador y conserva su sesión', async () => {
  const user = userEvent.setup()
  await abrir('/admin/usuarios/1/editar')
  await user.selectOptions(await screen.findByLabelText('Rol'), 'CLIENTE')
  await user.click(screen.getByRole('button', { name: 'Guardar usuario' }))
  expect(await screen.findByText('Debe permanecer al menos un administrador en el sistema.')).toBeInTheDocument()
  expect(JSON.parse(sessionStorage.getItem('usuarioSesion')).rol).toBe('ADMINISTRADOR')
})

test('la creación de usuarios mantiene las validaciones del registro', async () => {
  const user = userEvent.setup()
  await abrir('/admin/usuarios/nuevo')
  await user.click(screen.getByRole('button', { name: 'Guardar usuario' }))
  expect(screen.getByText('Ingresa tu RUT.')).toBeInTheDocument()
  expect(screen.getByText('Usa una contraseña de al menos 6 caracteres.')).toBeInTheDocument()
  expect(screen.queryByText('Usuario creado.')).not.toBeInTheDocument()
})
