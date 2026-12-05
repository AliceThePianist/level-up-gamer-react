import { Alert, Col, Container, Row } from 'react-bootstrap'
import ProductCard from '../components/ProductCard'

export default function Ofertas({ productos, carrito, agregarProducto, disponible }) {
  const gratuitos = productos.filter((producto) => producto.precio === 0 && producto.stock > 0)
  return (<main id="contenido" tabIndex={-1} className="seccion fondo-suave"><Container>
    <h1>Ofertas</h1><p>Productos gratuitos con stock disponible. El precio mostrado es el precio actual del catálogo.</p>
    {disponible && !gratuitos.length && <Alert variant="info">Actualmente no hay productos gratuitos disponibles.</Alert>}
    <Row className="g-4">{gratuitos.map((producto) => <Col md={6} lg={4} key={producto.id}>
      <ProductCard producto={producto} cantidad={carrito.find((item) => item.id === producto.id)?.cantidad || 0} agregarProducto={agregarProducto} />
    </Col>)}</Row>
  </Container></main>)
}
