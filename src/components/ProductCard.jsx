import { useState } from 'react'
import { Button, Card } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { urlImagen } from '../data/api'

function ProductCard({ producto, agregarProducto, cantidad = 0, mostrarEnlace = true, mostrarDescripcion = true, tituloAs = 'h2' }) {
  const [agregado, setAgregado] = useState(false)
  const [imagenFallida, setImagenFallida] = useState(null)
  const imagen = urlImagen(producto.imagen)

  function agregar() {
    if (cantidad >= producto.stock) return
    agregarProducto(producto.id)
    setAgregado(true)
  }
  return (
    <Card as="article" className="tarjeta-producto h-100">
      {imagen && imagenFallida !== imagen ? (
        <Card.Img variant="top" src={imagen} alt={producto.nombre} loading="lazy" onError={() => setImagenFallida(imagen)} />
      ) : (
        <div className="card-img-top d-flex align-items-center justify-content-center text-secondary small">Imagen no disponible</div>
      )}
      <Card.Body className="d-flex flex-column">
        <p className="etiqueta small">{producto.categoria}</p>
        <Card.Title as={tituloAs} className="h5 mb-4">{producto.nombre}</Card.Title>
        {producto.codigo && <p className="small text-secondary">Código: {producto.codigo}</p>}
        {mostrarEnlace && <Link to={`/producto/${producto.id}`} className="mb-3" aria-label={`Ver detalle de ${producto.nombre}`}>Ver detalle</Link>}
        {mostrarDescripcion && <Card.Text className="text-secondary">{producto.descripcion}</Card.Text>}
        <p className="precio mt-auto mb-0">${producto.precio.toLocaleString('es-CL')} <span>CLP</span></p>
        <p className="small mt-2 mb-0">{producto.stock === 0 ? 'Sin stock' : `Stock disponible: ${producto.stock}`}</p>
        {producto.stock > 0 && producto.stock <= (producto.stockCritico ?? 5) && <p className="small text-warning-emphasis">Stock bajo</p>}
        {cantidad >= producto.stock && producto.stock > 0 && <p className="small">Ya tienes todas las unidades disponibles en el carrito.</p>}
        {agregarProducto && <Button variant="success" className="mt-3" onClick={agregar} disabled={cantidad >= producto.stock} aria-label={`Agregar ${producto.nombre} al carrito`}>Agregar al carrito</Button>}
        <p className="text-success small mt-2 mb-0" role="status">{agregado ? 'Producto agregado al carrito.' : ''}</p>
      </Card.Body>
    </Card>
  )
}

export default ProductCard
