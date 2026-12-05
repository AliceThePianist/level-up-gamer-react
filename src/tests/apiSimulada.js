import { vi } from 'vitest'
import axios from 'axios'
import { productosIniciales } from '../data/productosIniciales'
import { ROL_ADMINISTRADOR, ROL_CLIENTE, ROL_VENDEDOR, ROLES } from '../data/roles'
import { validarRegistro } from '../utils/validarRegistro'
import { validarProducto } from '../utils/validarProducto'

export const productosApi = []
export const pedidosApi = []
export const correoAdministrador = 'administrador@example.test'
export const claveAdministrador = crypto.randomUUID()
const usuarios = new Map()
const tokens = new Map()
let siguienteId
let siguienteToken

function respuesta(status, datos) {
  const resultado = { status, data: structuredClone(datos) }
  if (status >= 400) throw new axios.AxiosError('Solicitud rechazada', undefined, undefined, undefined, resultado)
  return resultado
}

export function crearUsuarioExistente(datos) {
  const correo = datos.correo.trim().toLowerCase()
  const dominio = correo.split('@')[1]
  const rol = datos.rol || ROL_CLIENTE
  const usuario = { ...datos, correo, id: usuarios.size + 1, rol,
    descuento: rol === ROL_CLIENTE && ['duoc.cl', 'duocuc.cl'].includes(dominio) ? 20 : 0 }
  usuarios.set(correo, usuario)
  return usuario
}

export function simularApi() {
  productosApi.splice(0, productosApi.length, ...structuredClone(productosIniciales).map((producto) => ({ ...producto, codigo: `LUG-${producto.id}`, stockCritico: 5 })))
  siguienteId = Math.max(...productosApi.map(({ id }) => id)) + 1
  usuarios.clear()
  pedidosApi.length = 0
  tokens.clear()
  siguienteToken = 1
  usuarios.set(correoAdministrador, { id: 1, nombre: 'Administrador', apellido: 'Local', rut: '111111111', fechaNacimiento: '2000-01-01', correo: correoAdministrador, rol: ROL_ADMINISTRADOR, descuento: 0, contrasena: claveAdministrador })
  vi.spyOn(axios, 'request').mockImplementation(async ({ url, method, data: body, headers, signal }) => {
    signal?.throwIfAborted()
    const { pathname } = new URL(url, 'http://localhost')
    const datos = body instanceof FormData ? undefined : body

    if (pathname === '/api/imagenes') {
      if (tokens.get(headers.Authorization)?.rol !== ROL_ADMINISTRADOR) return respuesta(403)
      if (method !== 'POST' || headers['Content-Type'] || !body.get('archivo')) return respuesta(400)
      return respuesta(201, { imagen: '/api/imagenes/12345678-1234-1234-1234-123456789abc.png' })
    }

    if (pathname === '/api/auth/registro') {
      const errores = validarRegistro({ ...datos, confirmacion: datos.contrasena })
      if (Object.keys(errores).length) return respuesta(400, { mensaje: Object.values(errores)[0] })
      if (usuarios.has(datos.correo)) return respuesta(409)
      const { contrasena: _, ...perfil } = crearUsuarioExistente({ ...datos, rol: ROL_CLIENTE })
      return respuesta(201, perfil)
    }
    if (pathname === '/api/auth/login') {
      const cuenta = usuarios.get(datos.correo)
      if (!cuenta || cuenta.contrasena !== datos.contrasena) return respuesta(401)
      const { contrasena: _, ...usuario } = cuenta
      const token = `token-de-prueba-${usuario.id}-${siguienteToken++}`
      tokens.set(`Bearer ${token}`, cuenta)
      return respuesta(200, { usuario, token, tipoToken: 'Bearer', expiraEn: 3600 })
    }

    const cuenta = tokens.get(headers.Authorization)
    if (pathname === '/api/auth/renovar') {
      if (!cuenta) return respuesta(401)
      const { contrasena: _, ...usuario } = cuenta
      const token = `token-de-prueba-${usuario.id}-${siguienteToken++}`
      tokens.set(`Bearer ${token}`, cuenta)
      return respuesta(200, { usuario, token, tipoToken: 'Bearer', expiraEn: 3600 })
    }
    if (pathname === '/api/usuarios/me') {
      if (!cuenta) return respuesta(401)
      if (method === 'PUT' && cuenta.rol === ROL_VENDEDOR) return respuesta(403)
      if (method === 'PUT') Object.assign(cuenta, { nombre: datos.nombre.trim(), apellido: datos.apellido.trim() })
      const { contrasena: _, ...perfil } = cuenta
      return respuesta(200, perfil)
    }
    if (pathname === '/api/pedidos' && method === 'POST') {
      if (!cuenta) return respuesta(401)
      if (cuenta.rol !== ROL_CLIENTE) return respuesta(403)
      const detalles = datos.productos.map(({ id, cantidad }, indice) => {
        const producto = productosApi.find((producto) => producto.id === id)
        return producto && cantidad > 0 && cantidad <= producto.stock
          ? { id: indice + 1, productoId: id, nombreProducto: producto.nombre, precioUnitario: producto.precio,
              cantidad, subtotal: producto.precio * cantidad }
          : null
      })
      if (!detalles.length || detalles.some((detalle) => !detalle)) return respuesta(409, { mensaje: 'Stock insuficiente.' })
      const subtotal = detalles.reduce((suma, detalle) => suma + detalle.subtotal, 0)
      const descuento = Math.round(subtotal * cuenta.descuento / 100)
      const pedido = { id: pedidosApi.length + 1, cliente: { id: cuenta.id, nombre: cuenta.nombre, apellido: cuenta.apellido },
        fecha: new Date().toISOString(), subtotal, descuento, total: subtotal - descuento, estado: 'PENDIENTE',
        pagado: false, detalles }
      detalles.forEach((detalle) => { productosApi.find((producto) => producto.id === detalle.productoId).stock -= detalle.cantidad })
      pedidosApi.push(pedido)
      return respuesta(201, pedido)
    }
    if (pathname === '/api/pedidos/mis-pedidos') {
      if (!cuenta) return respuesta(401)
      return respuesta(200, pedidosApi.filter((pedido) => pedido.cliente.id === cuenta.id))
    }
    if (/^\/api\/pedidos\/\d+$/.test(pathname)) {
      if (!cuenta) return respuesta(401)
      const pedido = pedidosApi.find((pedido) => pedido.id === Number(pathname.split('/').pop()))
      if (!pedido || (![ROL_ADMINISTRADOR, ROL_VENDEDOR].includes(cuenta.rol) && pedido.cliente.id !== cuenta.id)) return respuesta(404)
      return respuesta(200, pedido)
    }
    if (pathname.startsWith('/api/admin/')) {
      if (!cuenta) return respuesta(401)
      if (cuenta.rol === ROL_VENDEDOR && pathname === '/api/admin/pedidos' && method === 'GET') return respuesta(200, pedidosApi)
      if (cuenta.rol !== ROL_ADMINISTRADOR) return respuesta(403)
      if (pathname.startsWith('/api/admin/usuarios')) {
        if (method === 'POST') {
          const errores = validarRegistro({ ...datos.usuario, confirmacion: datos.usuario.contrasena })
          if (Object.keys(errores).length || !ROLES.includes(datos.rol)) return respuesta(400)
          if (usuarios.has(datos.usuario.correo)) return respuesta(409, { mensaje: 'Este correo ya está registrado.' })
          const { contrasena: _, ...perfil } = crearUsuarioExistente({ ...datos.usuario, rol: datos.rol })
          return respuesta(201, perfil)
        }
        const id = Number(pathname.split('/').pop())
        const lista = [...usuarios.values()]
        const elegido = lista.find((usuario) => usuario.id === id)
        if (method === 'PUT') {
          if (!elegido) return respuesta(404)
          if (elegido.rol === ROL_ADMINISTRADOR && datos.rol !== ROL_ADMINISTRADOR && lista.filter((usuario) => usuario.rol === ROL_ADMINISTRADOR).length === 1) return respuesta(409, { mensaje: 'Debe permanecer al menos un administrador en el sistema.' })
          if (!ROLES.includes(datos.rol) || datos.perfil.nombre.trim().length < 3 || datos.perfil.nombre.trim().length > 50 || !datos.perfil.apellido.trim() || datos.perfil.apellido.trim().length > 100) return respuesta(400)
          Object.assign(elegido, datos.perfil, { rol: datos.rol })
        }
        if (id && !elegido) return respuesta(404)
        const perfiles = (id ? [elegido] : lista).map((usuario) => {
          const { contrasena: _, ...perfil } = usuario
          return perfil
        })
        return respuesta(200, id ? perfiles[0] : perfiles)
      }
      if (pathname === '/api/admin/pedidos') return respuesta(200, pedidosApi)
      if (pathname === '/api/admin/resumen') return respuesta(200, {
        productos: productosApi.length, usuarios: usuarios.size, pedidos: pedidosApi.length,
        pedidosPendientes: pedidosApi.filter((pedido) => pedido.estado === 'PENDIENTE').length,
        productosStockBajo: productosApi.filter((producto) => producto.stock <= producto.stockCritico).length,
      })
      const pedido = pedidosApi.find((pedido) => pedido.id === Number(pathname.split('/')[4]))
      if (!pedido) return respuesta(404)
      if (method === 'PATCH') {
        if (datos.estado === 'CANCELADO' && pedido.estado !== 'CANCELADO') {
          pedido.detalles.forEach((detalle) => {
            productosApi.find((producto) => producto.id === detalle.productoId).stock += detalle.cantidad
          })
        }
        pedido.estado = datos.estado
        return respuesta(200, pedido)
      }
    }
    const coincidencia = /^\/api\/productos(?:\/(\d+))?$/.exec(pathname)
    if (!coincidencia) return respuesta(404)
    const id = Number(coincidencia[1])
    const indice = productosApi.findIndex((producto) => producto.id === id)
    if (method === 'GET') return id
      ? indice === -1 ? respuesta(404) : respuesta(200, productosApi[indice])
      : respuesta(200, productosApi)

    const rol = cuenta?.rol
    if (!rol) return respuesta(401)
    if (rol !== ROL_ADMINISTRADOR) return respuesta(403)
    if (['POST', 'PUT'].includes(method)) {
      const errores = validarProducto({ ...datos, precio: String(datos.precio ?? ''), stock: String(datos.stock ?? '') })
      if (Object.keys(errores).length) return respuesta(400)
      if (productosApi.some((producto) => producto.id !== id && producto.codigo.toUpperCase() === datos.codigo.trim().toUpperCase())) return respuesta(409, { mensaje: 'El código de producto ya está registrado.' })
    }
    if (method === 'POST') {
      const producto = { ...datos, id: siguienteId++ }
      productosApi.push(producto)
      return respuesta(201, producto)
    }
    if (indice === -1) return respuesta(404)
    if (method === 'PUT') {
      productosApi[indice] = { ...datos, id }
      return respuesta(200, productosApi[indice])
    }
    if (method === 'DELETE') {
      productosApi.splice(indice, 1)
      return respuesta(204)
    }
    return respuesta(405)
  })
}
