import { solicitar } from './api'
import { ROL_ADMINISTRADOR, ROL_CLIENTE } from './roles'

const claveSesion = 'usuarioSesion'

function perfilDeSesion({ id, nombre, rol, descuento, token, expiraEn }) {
  return { id, nombre, rol, descuento, token, expiraEn }
}

function sesionDesdeRespuesta(respuesta) {
  if (typeof respuesta?.token !== 'string' || !respuesta.token ||
      !Number.isSafeInteger(respuesta.usuario?.id) || respuesta.usuario.id <= 0 ||
      typeof respuesta.usuario.nombre !== 'string' ||
      ![ROL_ADMINISTRADOR, ROL_CLIENTE].includes(respuesta.usuario.rol) ||
      !Number.isFinite(respuesta.expiraEn) || respuesta.expiraEn <= 0) {
    throw new Error('El servidor devolvió una sesión inválida.')
  }
  return perfilDeSesion({
    ...respuesta.usuario,
    token: respuesta.token,
    expiraEn: Date.now() + respuesta.expiraEn * 1000,
  })
}

export async function iniciarSesion(correo, contrasena) {
  const respuesta = await solicitar('/api/auth/login', {
    metodo: 'POST', datos: { correo: correo.trim().toLowerCase(), contrasena },
  })
  const sesion = sesionDesdeRespuesta(respuesta)
  guardarSesion(sesion)
  return sesion
}

export async function renovarSesion(token, signal) {
  const respuesta = await solicitar('/api/auth/renovar', { metodo: 'POST', token, signal })
  // App comprueba que siga siendo la misma sesión antes de guardarla.
  return sesionDesdeRespuesta(respuesta)
}

export function leerSesion() {
  try {
    const sesion = JSON.parse(sessionStorage.getItem(claveSesion) || 'null')
    if (!sesion) return null
    if (typeof sesion.token !== 'string' || !sesion.token || typeof sesion.nombre !== 'string' ||
        ![ROL_ADMINISTRADOR, ROL_CLIENTE].includes(sesion.rol) ||
        !Number.isFinite(sesion.expiraEn) || sesion.expiraEn <= Date.now()) {
      eliminarSesion()
      return null
    }
    return perfilDeSesion(sesion)
  } catch {
    return null
  }
}

export function eliminarSesion() {
  sessionStorage.removeItem(claveSesion)
}

export function guardarSesion(sesion) {
  sessionStorage.setItem(claveSesion, JSON.stringify(perfilDeSesion(sesion)))
}

export function eliminarUsuariosLocales() {
  try {
    localStorage.removeItem('levelup-usuarios-demo')
  } catch {
    // La API de autenticación funciona aunque el almacenamiento local esté bloqueado.
  }
}
