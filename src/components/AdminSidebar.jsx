import { Nav } from 'react-bootstrap'
import { NavLink } from 'react-router-dom'

function AdminSidebar({ soloLectura = false }) {
  return (
    <aside className="border rounded p-3 bg-white">
      <h2 className="h5">{soloLectura ? 'Consultas' : 'Administración'}</h2>
      <Nav variant="pills" className="flex-column" aria-label="Administración">
        {!soloLectura && <Nav.Link as={NavLink} to="/admin/resumen">Resumen</Nav.Link>}
        <Nav.Link as={NavLink} to="/admin/productos" end>Listar productos</Nav.Link>
        {!soloLectura && <Nav.Link as={NavLink} to="/admin/productos/nuevo">Agregar producto</Nav.Link>}
        {!soloLectura && <Nav.Link as={NavLink} to="/admin/usuarios">Usuarios</Nav.Link>}
        <Nav.Link as={NavLink} to="/admin/pedidos">Pedidos</Nav.Link>
      </Nav>
    </aside>
  )
}

export default AdminSidebar
