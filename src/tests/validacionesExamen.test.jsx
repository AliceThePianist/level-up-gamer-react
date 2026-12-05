import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, test } from 'vitest'
import { esRutValido, normalizarRut } from '../utils/validarRut'
import { validarRegistro } from '../utils/validarRegistro'
import { validarProducto } from '../utils/validarProducto'
import Registro from '../views/Registro'
import { iniciarSesion } from '../data/sesion'
import { crearUsuarioExistente } from './apiSimulada'

const registro = { nombre: 'Cliente', apellido: 'Ejemplo', rut: '123456785', fechaNacimiento: '2000-01-01', correo: 'cliente@gmail.com', contrasena: 'ClaveMayorDeDiez', confirmacion: 'ClaveMayorDeDiez' }

test.each(['12.345.678-5', '12345670k', '123456750', '111111111'])('acepta el RUT %s y normaliza su formato', (rut) => {
  expect(esRutValido(rut)).toBe(true)
  expect(normalizarRut(rut)).toMatch(/^[0-9]{6,8}[0-9K]$/)
})

test.each(['123456786', '000000000', '1234K', '1234567890', 'ABC123456', '', null])('rechaza el RUT inválido %s', (rut) => {
  expect(esRutValido(rut)).toBe(false)
})

test.each(['alumno@duoc.cl', 'profesor@profesor.duoc.cl', 'cliente@gmail.com'])('permite registrar el dominio exacto de %s', (correo) => {
  expect(validarRegistro({ ...registro, correo })).toEqual({})
})

test.each(['cliente@duoc.cl.example.com', 'cliente@otroprofesor.duoc.cl', 'cliente@duocuc.cl', 'cliente@example.com'])('rechaza un nuevo registro con %s', (correo) => {
  expect(validarRegistro({ ...registro, correo })).toHaveProperty('correo')
})

test('respeta los límites de nombre, apellido y correo y mantiene las contraseñas existentes', () => {
  expect(validarRegistro({ ...registro, nombre: 'A'.repeat(50), apellido: 'B'.repeat(100) })).toEqual({})
  expect(validarRegistro({ ...registro, nombre: 'A'.repeat(51), apellido: 'B'.repeat(101), correo: `${'a'.repeat(95)}@gmail.com` })).toMatchObject({ nombre: expect.any(String), apellido: expect.any(String), correo: expect.any(String) })
  expect(validarRegistro({ ...registro, contrasena: '12345', confirmacion: '12345' })).toHaveProperty('contrasena')
  expect(validarRegistro({ ...registro, contrasena: 'á'.repeat(37), confirmacion: 'á'.repeat(37) })).toHaveProperty('contrasena')
})

test('comprueba límites de producto y no admite stock decimal', () => {
  const producto = { codigo: 'TEC-001', nombre: 'A'.repeat(100), descripcion: 'B'.repeat(500), categoria: 'Accesorios', precio: '1.50', stock: '0' }
  expect(validarProducto(producto)).toEqual({})
  expect(validarProducto({ ...producto, nombre: 'A'.repeat(101), descripcion: 'B'.repeat(501), stock: '1.5' })).toMatchObject({ nombre: expect.any(String), descripcion: expect.any(String), stock: expect.any(String) })
})

test('los controles del registro muestran los mismos límites que las validaciones', () => {
  render(<MemoryRouter><Registro /></MemoryRouter>)
  expect(screen.getByLabelText('Nombre', { exact: true })).toHaveAttribute('maxlength', '50')
  expect(screen.getByLabelText('Apellido', { exact: true })).toHaveAttribute('maxlength', '100')
  expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('maxlength', '100')
})

test('una cuenta anterior conserva su login aunque su dominio ya no permita nuevos registros', async () => {
  crearUsuarioExistente({ ...registro, correo: 'anterior@duocuc.cl' })
  expect(await iniciarSesion('anterior@duocuc.cl', registro.contrasena)).toMatchObject({ rol: 'CLIENTE', descuento: 20 })
})
