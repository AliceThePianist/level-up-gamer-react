import { Alert, Button, Table } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { useConsulta } from '../../data/useConsulta'
import EstadoConsulta from '../../components/EstadoConsulta'

export default function AdminUsuarios({ solicitarPrivado }) {
  const consulta = useConsulta('/api/admin/usuarios', solicitarPrivado)
  return (<>
    <h1>Administrar usuarios</h1>
    <Button as={Link} to="/admin/usuarios/nuevo" variant="success" className="mb-3">Nuevo usuario</Button>
    <EstadoConsulta {...consulta} />
    {consulta.datos?.length === 0 && <Alert variant="info">No hay usuarios registrados.</Alert>}
    {consulta.datos?.length > 0 && <Table responsive bordered hover className="bg-white align-middle">
      <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Acciones</th></tr></thead>
      <tbody>{consulta.datos.map((usuario) => <tr key={usuario.id}>
        <td>{usuario.nombre} {usuario.apellido}</td><td>{usuario.correo}</td><td>{usuario.rol}</td>
        <td><Link to={`/admin/usuarios/${usuario.id}/editar`} aria-label={`Editar ${usuario.nombre}`}>Ver y editar</Link></td>
      </tr>)}</tbody>
    </Table>}
  </>)
}
