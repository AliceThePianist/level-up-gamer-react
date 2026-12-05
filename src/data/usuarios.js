import { solicitar } from './api'
import { normalizarRut } from '../utils/validarRut'

export function registrarUsuario({ nombre, apellido, rut, fechaNacimiento, correo, contrasena }) {
  return solicitar('/api/auth/registro', {
    metodo: 'POST',
    datos: {
      nombre: nombre.trim(), apellido: apellido.trim(), rut: normalizarRut(rut),
      fechaNacimiento, correo: correo.trim().toLowerCase(), contrasena,
    },
  })
}
