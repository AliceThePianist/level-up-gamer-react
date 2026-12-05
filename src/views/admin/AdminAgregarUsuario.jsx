import { Link } from 'react-router-dom'
import FormularioUsuario from '../../components/FormularioUsuario'

export default function AdminAgregarUsuario({ solicitarPrivado }) {
  return (<>
    <h1>Crear usuario</h1>
    <FormularioUsuario guardar={(datos) => solicitarPrivado('/api/admin/usuarios', { metodo: 'POST', datos })} />
    <Link to="/admin/usuarios" className="d-inline-block mt-3">Volver a usuarios</Link>
  </>)
}
