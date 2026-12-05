import { Card, Col, Container, Row } from 'react-bootstrap'
import { Link, useParams } from 'react-router-dom'
import { articulos } from '../data/articulos'

export default function Blog() {
  const { slug } = useParams()
  const articulo = articulos.find((item) => item.slug === slug)
  return (<main id="contenido" tabIndex={-1} className="seccion fondo-suave"><Container>
    {slug ? articulo ? <article className="mx-auto" style={{ maxWidth: 850 }}>
      <Link to="/blog">Volver al blog</Link>
      <h1 className="mt-3">{articulo.titulo}</h1>
      <p className="lead">{articulo.resumen}</p>
      <img className="imagen-blog mb-4" src={articulo.imagen} alt={articulo.alternativo} />
      {articulo.secciones.map(([titulo, texto]) => <section key={titulo} className="mb-4"><h2 className="h4">{titulo}</h2><p>{texto}</p></section>)}
      {articulo.fuente && <p className="small">Referencia técnica: <a href={articulo.fuente} target="_blank" rel="noreferrer">Guía de componentes y compatibilidad de Intel</a>.</p>}
    </article> : <><h1>Artículo no encontrado</h1><Link to="/blog">Volver al blog</Link></> : <>
      <h1>Blog Level-Up Gamer</h1><p>Guías para preparar tu próxima partida.</p>
      <Row className="g-4">{articulos.map((item) => <Col md={6} key={item.slug}><Card className="h-100">
        <Card.Img variant="top" className="imagen-blog" src={item.imagen} alt={item.alternativo} />
        <Card.Body><h2 className="h4">{item.titulo}</h2><p>{item.resumen}</p><Link to={`/blog/${item.slug}`}>Leer {item.titulo}</Link></Card.Body>
      </Card></Col>)}</Row>
    </>}
  </Container></main>)
}
