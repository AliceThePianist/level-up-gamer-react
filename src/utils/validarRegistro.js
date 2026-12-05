import { esRutValido } from './validarRut'

export function validarRegistro(formulario, hoy = new Date()) {
  const errores = {}
  if (formulario.nombre.trim().length < 3 || formulario.nombre.trim().length > 50) errores.nombre = 'Ingresa un nombre de 3 a 50 caracteres.'
  if (!formulario.apellido.trim() || formulario.apellido.trim().length > 100) errores.apellido = 'Ingresa un apellido de hasta 100 caracteres.'
  if (!formulario.rut.trim()) {
    errores.rut = 'Ingresa tu RUT.'
  } else if (!esRutValido(formulario.rut)) {
    errores.rut = 'Ingresa un RUT chileno válido, incluido su dígito verificador.'
  }

  const nacimiento = new Date(`${formulario.fechaNacimiento}T00:00:00`)
  const [anio, mesNacimiento, dia] = formulario.fechaNacimiento.split('-').map(Number)
  const fechaValida = nacimiento.getFullYear() === anio && nacimiento.getMonth() + 1 === mesNacimiento && nacimiento.getDate() === dia
  if (!fechaValida || Number.isNaN(nacimiento.getTime()) || nacimiento > hoy) {
    errores.fechaNacimiento = 'Ingresa una fecha de nacimiento válida, no futura.'
  } else {
    let edad = hoy.getFullYear() - nacimiento.getFullYear()
    const mes = hoy.getMonth() - nacimiento.getMonth()
    if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) edad -= 1
    if (edad < 18) errores.fechaNacimiento = 'Debes tener al menos 18 años para registrarte.'
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formulario.correo.trim())) {
    errores.correo = 'Ingresa un correo válido, por ejemplo nombre@correo.cl.'
  } else if (formulario.correo.trim().length > 100) {
    errores.correo = 'El correo debe tener como máximo 100 caracteres.'
  } else if (!['duoc.cl', 'profesor.duoc.cl', 'gmail.com'].includes(formulario.correo.trim().toLowerCase().split('@')[1])) {
    errores.correo = 'Usa un correo @duoc.cl, @profesor.duoc.cl o @gmail.com.'
  }
  if (formulario.contrasena.trim().length < 6) errores.contrasena = 'Usa una contraseña de al menos 6 caracteres.'
  if (new TextEncoder().encode(formulario.contrasena).length > 72) errores.contrasena = 'La contraseña no puede superar 72 bytes.'
  if (!formulario.confirmacion) {
    errores.confirmacion = 'Confirma tu contraseña.'
  } else if (formulario.contrasena !== formulario.confirmacion) {
    errores.confirmacion = 'Las contraseñas no coinciden.'
  }
  return errores
}
