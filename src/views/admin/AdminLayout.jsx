import { Alert, Col, Container, Row } from 'react-bootstrap'
import { Link, Outlet, useLocation } from 'react-router-dom'
import AdminSidebar from '../../components/AdminSidebar'
import { ROL_ADMINISTRADOR, ROL_VENDEDOR } from '../../data/roles'

function AdminLayout({ usuario }) {
  const { pathname } = useLocation()
  const soloLectura = usuario?.rol === ROL_VENDEDOR
  const permitido = !soloLectura || pathname === '/admin' || /^\/admin\/(productos\/?|pedidos(?:\/\d+)?\/?)$/.test(pathname)
  return (
    <main id="contenido" tabIndex={-1} className="seccion fondo-suave">
      <Container>
        {usuario?.rol !== ROL_ADMINISTRADOR && !soloLectura ? (
          <>
            <h1>Acceso administrativo</h1>
            <Alert variant="warning">
              {usuario ? (
                <>Tu cuenta no tiene acceso a la administración. <Link to="/productos">Volver al catálogo</Link></>
              ) : (
                <>Debes iniciar sesión como administrador. <Link to="/login">Ir al login</Link></>
              )}
            </Alert>
          </>
        ) : (
          <>
            <Row className="g-4">
              <Col lg={3}><AdminSidebar soloLectura={soloLectura} /></Col>
              <Col lg={9}>{permitido ? <Outlet /> : <Alert variant="warning">Esta función está reservada al administrador.</Alert>}</Col>
            </Row>
          </>
        )}
      </Container>
    </main>
  )
}

export default AdminLayout
