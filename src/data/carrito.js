export const CLAVE_CARRITO = 'levelup-carrito'

function datosValidos(datos) {
  if (!Array.isArray(datos)) return []
  const items = []
  for (const item of datos) {
    if (!item || !Number.isSafeInteger(item.id) || item.id <= 0 ||
        !Number.isSafeInteger(item.cantidad) || item.cantidad <= 0 ||
        items.some((guardado) => guardado.id === item.id)) continue
    items.push({ id: item.id, cantidad: item.cantidad })
  }
  return items
}

export function leerCarrito() {
  try {
    return datosValidos(JSON.parse(localStorage.getItem(CLAVE_CARRITO) || '[]'))
  } catch {
    return []
  }
}

export function guardarCarrito(carrito) {
  try {
    localStorage.setItem(CLAVE_CARRITO, JSON.stringify(datosValidos(carrito)))
    return true
  } catch {
    return false
  }
}

export function sincronizarCarrito(carrito, productos) {
  return datosValidos(carrito).map((item) => {
    const producto = productos.find((producto) => producto.id === item.id)
    const stock = Number.isSafeInteger(producto?.stock) && producto.stock > 0 ? producto.stock : 0
    return { id: item.id, cantidad: Math.min(item.cantidad, stock) }
  }).filter((item) => item.cantidad > 0)
}
