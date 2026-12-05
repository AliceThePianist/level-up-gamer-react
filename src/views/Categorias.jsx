import { Card, Col, Container, Row } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { categoriasDelCatalogo } from '../data/categorias'

export default function Categorias({ productos }) {
  return (<main id="contenido" tabIndex={-1} className="seccion fondo-suave"><Container>
    <h1>Categorías</h1><p>Explora el catálogo según lo que buscas.</p>
    <Row className="g-3">{categoriasDelCatalogo(productos).map((categoria) => <Col sm={6} lg={4} key={categoria}>
      <Card className="h-100"><Card.Body><h2 className="h5">{categoria}</h2>
        <p>{productos.filter((producto) => producto.categoria === categoria).length} productos en el catálogo</p>
        <Link to={`/productos?categoria=${encodeURIComponent(categoria)}`}>Ver {categoria}</Link>
      </Card.Body></Card>
    </Col>)}</Row>
  </Container></main>)
}
