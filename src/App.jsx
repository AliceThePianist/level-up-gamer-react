import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Button, Container } from 'react-bootstrap'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Home from './views/Home'
import Productos from './views/Productos'
import Carrito from './views/Carrito'
import Registro from './views/Registro'
import Login from './views/Login'
import { leerSesion, eliminarSesion, eliminarUsuariosLocales, guardarSesion, renovarSesion } from './data/sesion'
import { ROL_ADMINISTRADOR, ROL_CLIENTE, ROL_VENDEDOR } from './data/roles'
import { cargarProductos, crearProducto, actualizarProducto, borrarProducto, subirImagen } from './data/productos'
import AdminLayout from './views/admin/AdminLayout'
import AdminProductos from './views/admin/AdminProductos'
import AdminAgregarProducto from './views/admin/AdminAgregarProducto'
import AdminEditarProducto from './views/admin/AdminEditarProducto'
import DetalleProducto from './views/DetalleProducto'
import { solicitar } from './data/api'
import CuentaLayout from './views/CuentaLayout'
import MiCuenta from './views/MiCuenta'
import Pedidos from './views/Pedidos'
import DetallePedido from './views/DetallePedido'
import ResumenAdmin from './views/admin/ResumenAdmin'
import { leerCarrito, guardarCarrito, sincronizarCarrito } from './data/carrito'
import AdminUsuarios from './views/admin/AdminUsuarios'
import AdminAgregarUsuario from './views/admin/AdminAgregarUsuario'
import AdminEditarUsuario from './views/admin/AdminEditarUsuario'
import { categoriasDelCatalogo } from './data/categorias'
import Blog from './views/Blog'
import Nosotros from './views/Nosotros'
import Contacto from './views/Contacto'
import Categorias from './views/Categorias'
import Ofertas from './views/Ofertas'

function App() {
  const [productos, setProductos] = useState([])
  const [catalogo, setCatalogo] = useState({ cargando: true, error: '' })
  const [intento, setIntento] = useState(0)
  const [usuarioSesion, setUsuarioSesion] = useState(leerSesion)
  const [errorSesion, setErrorSesion] = useState('')

  // Solo guardamos identificador y cantidad; los datos del producto tienen una única fuente.
  const [carrito, setCarrito] = useState(leerCarrito)
  const [avisoCarrito, setAvisoCarrito] = useState('')
  const [carritoSinGuardar, setCarritoSinGuardar] = useState(false)
  const [ultimaCompra, setUltimaCompra] = useState(null)
  const [registrandoPedido, setRegistrandoPedido] = useState(false)
  const [errorPedido, setErrorPedido] = useState('')
  const pedidoEnCurso = useRef(false)
  const sesionActual = useRef(usuarioSesion)
  const versionSesion = useRef(0)
  const versionPerfil = useRef(0)
  const noRenovar = useRef(false)
  sesionActual.current = usuarioSesion
  const { pathname, hash } = useLocation()
  const unidades = carrito.reduce((suma, item) => suma + item.cantidad, 0)
  const subtotal = carrito.reduce((suma, item) => {
    const producto = productos.find((producto) => producto.id === item.id)
    return suma + (producto ? producto.precio * item.cantidad : 0)
  }, 0)
  const descuento = usuarioSesion?.rol === ROL_CLIENTE && usuarioSesion.descuento === 20 ? Math.round(subtotal * 0.2) : 0
  const total = subtotal - descuento

  const actualizarSesion = useCallback((usuario) => {
    versionSesion.current += 1
    noRenovar.current = false
    sesionActual.current = usuario
    setUsuarioSesion(usuario)
    setErrorSesion('')
    setUltimaCompra(null)
    setErrorPedido('')
  }, [])

  const cerrarSesion = useCallback(() => {
    actualizarSesion(null)
    try {
      eliminarSesion()
    } catch {
      setErrorSesion('La sesión se cerró, pero no se pudo limpiar el almacenamiento del navegador.')
    }
  }, [actualizarSesion])

  // Navegar sin recargar conserva el carrito y permite volver a las secciones de Inicio.
  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash])

  useEffect(() => {
    eliminarUsuariosLocales()
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- El aviso depende del resultado de localStorage, un sistema externo a React.
    setCarritoSinGuardar(!guardarCarrito(carrito))
  }, [carrito])

  useEffect(() => {
    const solicitud = new AbortController()
    cargarProductos(solicitud.signal).then((datos) => {
      if (solicitud.signal.aborted) return
      setProductos(datos)
      setCarrito((actual) => sincronizarCarrito(actual, datos))
      setCatalogo({ cargando: false, error: '' })
    }).catch((error) => {
      if (!solicitud.signal.aborted) setCatalogo({ cargando: false, error: error.message })
    })
    return () => solicitud.abort()
  }, [intento])

  const tokenSesion = usuarioSesion?.token
  const venceSesion = usuarioSesion?.expiraEn
  useEffect(() => {
    if (!tokenSesion) return
    const solicitud = new AbortController()
    const version = versionSesion.current
    const esSesionActual = () => !solicitud.signal.aborted &&
      versionSesion.current === version && sesionActual.current?.token === tokenSesion
    const expirar = () => {
      if (!esSesionActual()) return
      cerrarSesion()
      setErrorSesion('Tu sesión terminó. Vuelve a iniciar sesión.')
    }
    const vencimiento = window.setTimeout(expirar, Math.max(0, venceSesion - Date.now()))
    // Una renovación por token, un minuto antes de su vencimiento.
    const renovacion = noRenovar.current ? null : window.setTimeout(async () => {
      const perfilAlRenovar = versionPerfil.current
      try {
        const renovada = await renovarSesion(tokenSesion, solicitud.signal)
        if (!esSesionActual()) return
        if (renovada.id !== sesionActual.current.id) {
          expirar()
          return
        }
        // Un perfil guardado después de iniciar la renovación tiene datos más recientes.
        const nueva = versionPerfil.current === perfilAlRenovar ? renovada : {
          ...renovada, nombre: sesionActual.current.nombre,
          rol: sesionActual.current.rol, descuento: sesionActual.current.descuento,
        }
        // Al llegar al máximo de sesión, el servidor ya no extiende el plazo.
        noRenovar.current = nueva.expiraEn <= venceSesion + 1000 || nueva.expiraEn - Date.now() <= 60000
        sesionActual.current = nueva
        setUsuarioSesion(nueva)
        try {
          guardarSesion(nueva)
        } catch {
          setErrorSesion('La sesión se renovó, pero no pudo guardarse para la próxima recarga.')
        }
      } catch (error) {
        if (!esSesionActual()) return
        if (error.status === 401) expirar()
        else {
          noRenovar.current = true
          setErrorSesion('No se pudo renovar la sesión. Puedes continuar hasta que venza e iniciar sesión nuevamente.')
        }
      }
    }, Math.max(0, venceSesion - Date.now() - 60000))
    return () => {
      solicitud.abort()
      window.clearTimeout(vencimiento)
      window.clearTimeout(renovacion)
    }
  }, [tokenSesion, venceSesion, cerrarSesion])

  function reintentarCatalogo() {
    setCatalogo({ cargando: true, error: '' })
    setIntento((actual) => actual + 1)
  }

  function agregarProducto(id, productoDetalle) {
    const producto = productoDetalle || productos.find((producto) => producto.id === id)
    if (!producto || producto.stock === 0) return
    if (productoDetalle) sincronizarProducto(productoDetalle)
    setCarrito((actual) => {
      if ((actual.find((item) => item.id === id)?.cantidad || 0) >= producto.stock) return actual
      const existe = actual.some((item) => item.id === id)
      return existe
        ? actual.map((item) => item.id === id ? { ...item, cantidad: item.cantidad + 1 } : item)
        : [...actual, { id, cantidad: 1 }]
    })
    setUltimaCompra(null)
  }

  function disminuirProducto(id) {
    setCarrito((actual) => actual.map((item) =>
      item.id === id && item.cantidad > 1 ? { ...item, cantidad: item.cantidad - 1 } : item,
    ))
  }

  function eliminarProducto(id) {
    setCarrito((actual) => actual.filter((item) => item.id !== id))
  }

  async function comprar() {
    if (carrito.length === 0 || pedidoEnCurso.current || usuarioSesion?.rol !== ROL_CLIENTE || catalogo.cargando || catalogo.error) return
    pedidoEnCurso.current = true
    setRegistrandoPedido(true)
    setErrorPedido('')
    const enviados = carrito.map(({ id, cantidad }) => ({ id, cantidad }))
    const version = versionSesion.current
    try {
      const pedido = await solicitarPrivado('/api/pedidos', { metodo: 'POST', datos: { productos: enviados } })
      // Conserva unidades que el usuario haya agregado mientras se enviaba el pedido.
      setCarrito((actual) => actual.map((item) => ({
        ...item, cantidad: item.cantidad - (enviados.find((enviado) => enviado.id === item.id)?.cantidad || 0),
      })).filter((item) => item.cantidad > 0))
      if (versionSesion.current === version) setUltimaCompra(pedido)
      setAvisoCarrito('')
      reintentarCatalogo()
    } catch (error) {
      if (versionSesion.current === version) setErrorPedido(error.message)
    } finally {
      pedidoEnCurso.current = false
      setRegistrandoPedido(false)
    }
  }

  const solicitarPrivado = useCallback(async (ruta, opciones = {}) => {
    const token = sesionActual.current?.token
    const version = versionSesion.current
    if (!token) throw new Error('Inicia sesión para continuar.')
    try {
      return await solicitar(ruta, { ...opciones, token })
    } catch (error) {
      if (error.status === 401 && versionSesion.current === version && sesionActual.current?.token === token) {
        cerrarSesion()
        setErrorSesion('Tu sesión terminó. Vuelve a iniciar sesión.')
      }
      throw error
    }
  }, [cerrarSesion])

  function actualizarPerfil(perfil) {
    if (!sesionActual.current || perfil.id !== sesionActual.current.id) return
    versionPerfil.current += 1
    const sesion = { ...sesionActual.current, nombre: perfil.nombre, rol: perfil.rol, descuento: perfil.descuento }
    sesionActual.current = sesion
    setUsuarioSesion(sesion)
    try {
      guardarSesion(sesion)
    } catch {
      setErrorSesion('Los datos se actualizaron. La sesión no pudo guardarse para la próxima recarga.')
    }
  }

  function guardarEnCatalogo(producto) {
    setProductos((actual) => actual.some((item) => item.id === producto.id)
      ? actual.map((item) => item.id === producto.id ? producto : item)
      : [...actual, producto])
  }

  function sincronizarProducto(producto) {
    guardarEnCatalogo(producto)
    if (carrito.some((item) => item.id === producto.id && item.cantidad > producto.stock)) {
      setAvisoCarrito('Se ajustaron las cantidades del carrito al stock disponible.')
    }
    setCarrito((actual) => actual.map((item) =>
      item.id === producto.id ? { ...item, cantidad: Math.min(item.cantidad, producto.stock) } : item,
    ).filter((item) => item.cantidad > 0))
  }

  async function solicitarCambio(operacion) {
    const sesion = sesionActual.current
    const version = versionSesion.current
    if (sesion?.rol !== ROL_ADMINISTRADOR) throw new Error('Tu cuenta no tiene permiso para realizar esta acción.')
    try {
      return await operacion(sesion.token)
    } catch (error) {
      if (error.status === 401 && versionSesion.current === version && sesionActual.current?.token === sesion.token) {
        cerrarSesion()
        setErrorSesion(error.message)
      }
      throw error
    }
  }

  function subirImagenCatalogo(archivo) {
    return solicitarCambio((token) => subirImagen(archivo, token))
  }

  async function agregarProductoCatalogo(datos) {
    const producto = await solicitarCambio((token) => crearProducto(datos, token))
    guardarEnCatalogo(producto)
  }

  async function eliminarProductoCatalogo(id) {
    await solicitarCambio((token) => borrarProducto(id, token))
    setProductos((actual) => actual.filter((producto) => producto.id !== id))
    setCarrito((actual) => actual.filter((item) => item.id !== id))
  }

  async function editarProductoCatalogo(id, datos) {
    const producto = await solicitarCambio((token) => actualizarProducto(id, datos, token))
    sincronizarProducto(producto)
  }

  return (
    <>
      <a className="saltar-contenido" href="#contenido">Saltar al contenido</a>
      <Navbar unidades={unidades} usuarioSesion={usuarioSesion} cerrarSesion={cerrarSesion} />
      {carritoSinGuardar && <Container className="mt-3">
        <Alert variant="warning" role="status" className="small py-2 mb-0">
          No se pudo guardar el carrito en este navegador. Podría perderse al recargar la página.
        </Alert>
      </Container>}
      {errorSesion && <Container className="mt-3"><Alert variant="danger">{errorSesion}</Alert></Container>}
      {catalogo.cargando && <Container className="mt-3"><Alert variant="info" role="status">Cargando catálogo…</Alert></Container>}
      {catalogo.error && <Container className="mt-3">
        <Alert variant="danger">
          No se pudo cargar el catálogo. {catalogo.error}{' '}
          <Button size="sm" variant="outline-danger" onClick={reintentarCatalogo}>Reintentar</Button>
        </Alert>
      </Container>}
      {avisoCarrito && <Container className="mt-3"><Alert variant="info" dismissible onClose={() => setAvisoCarrito('')}>{avisoCarrito}</Alert></Container>}
      <Routes>
        <Route path="/login" element={<Login alIniciarSesion={actualizarSesion} />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/nosotros" element={<Nosotros />} />
        <Route path="/contacto" element={<Contacto />} />
        <Route path="/blog/:slug?" element={<Blog />} />
        <Route path="/categorias" element={<Categorias productos={productos} />} />
        <Route path="/ofertas" element={<Ofertas productos={productos} carrito={carrito} agregarProducto={usuarioSesion?.rol === ROL_VENDEDOR ? undefined : agregarProducto} disponible={!catalogo.cargando && !catalogo.error} />} />
        <Route path="/" element={<Home productos={productos} carrito={carrito} agregarProducto={usuarioSesion?.rol === ROL_VENDEDOR ? undefined : agregarProducto} />} />
        <Route path="/productos" element={<Productos productos={productos} carrito={carrito} agregarProducto={usuarioSesion?.rol === ROL_VENDEDOR ? undefined : agregarProducto} disponible={!catalogo.cargando && !catalogo.error} />} />
        <Route path="/producto/:id?" element={<DetalleProducto carrito={carrito} agregarProducto={usuarioSesion?.rol === ROL_VENDEDOR ? undefined : agregarProducto} />} />
        <Route path="/carrito" element={
          <Carrito
            productos={productos} carrito={carrito} subtotal={subtotal} descuento={descuento}
            total={total} ultimaCompra={ultimaCompra} aumentarProducto={agregarProducto}
            disminuirProducto={disminuirProducto} eliminarProducto={eliminarProducto} comprar={comprar}
            usuarioSesion={usuarioSesion} registrandoPedido={registrandoPedido} errorPedido={errorPedido}
            disponible={!catalogo.cargando && !catalogo.error}
          />
        } />
        <Route path="/admin" element={<AdminLayout key={usuarioSesion?.id || 'invitado'} usuario={usuarioSesion} />}>
          <Route index element={<Navigate to="productos" replace />} />
          <Route path="productos" element={<AdminProductos productos={productos} eliminarProducto={eliminarProductoCatalogo} disponible={!catalogo.cargando && !catalogo.error} soloLectura={usuarioSesion?.rol === ROL_VENDEDOR} />} />
          <Route path="productos/nuevo" element={<AdminAgregarProducto agregarProducto={agregarProductoCatalogo} subirImagen={subirImagenCatalogo} categorias={categoriasDelCatalogo(productos)} />} />
          <Route path="productos/:id/editar" element={<AdminEditarProducto editarProducto={editarProductoCatalogo} subirImagen={subirImagenCatalogo} categorias={categoriasDelCatalogo(productos)} />} />
          <Route path="pedidos" element={<Pedidos administrador soloLectura={usuarioSesion?.rol === ROL_VENDEDOR} solicitarPrivado={solicitarPrivado} />} />
          <Route path="pedidos/:id" element={<DetallePedido key={pathname} administrador soloLectura={usuarioSesion?.rol === ROL_VENDEDOR} solicitarPrivado={solicitarPrivado} alCambiarEstado={reintentarCatalogo} />} />
          <Route path="resumen" element={<ResumenAdmin solicitarPrivado={solicitarPrivado} />} />
          <Route path="usuarios" element={<AdminUsuarios solicitarPrivado={solicitarPrivado} />} />
          <Route path="usuarios/nuevo" element={<AdminAgregarUsuario solicitarPrivado={solicitarPrivado} />} />
          <Route path="usuarios/:id/editar" element={<AdminEditarUsuario solicitarPrivado={solicitarPrivado} actualizarPerfil={actualizarPerfil} />} />
          <Route path="*" element={<Alert variant="warning">La sección solicitada no está disponible.</Alert>} />
        </Route>
        <Route element={<CuentaLayout key={usuarioSesion?.id || 'invitado'} usuario={usuarioSesion} />}>
          <Route path="/mi-cuenta" element={<MiCuenta solicitarPrivado={solicitarPrivado} actualizarPerfil={actualizarPerfil} cerrarSesion={cerrarSesion} />} />
        </Route>
        <Route element={<CuentaLayout key={usuarioSesion?.id || 'invitado'} usuario={usuarioSesion} soloCliente />}>
          <Route path="/mis-pedidos" element={<Pedidos solicitarPrivado={solicitarPrivado} />} />
          <Route path="/mis-pedidos/:id" element={<DetallePedido key={pathname} solicitarPrivado={solicitarPrivado} />} />
        </Route>
      </Routes>
      <Footer />
    </>
  )
}

export default App
