import { Link, useParams } from 'react-router-dom'
import FormularioUsuario from '../../components/FormularioUsuario'
import EstadoConsulta from '../../components/EstadoConsulta'
import { useConsulta } from '../../data/useConsulta'

export default function AdminEditarUsuario({ solicitarPrivado, actualizarPerfil }) {
  const { id } = useParams()
  const consulta = useConsulta(`/api/admin/usuarios/${id}`, solicitarPrivado)
  async function guardar(datos) {
    const usuario = await solicitarPrivado(`/api/admin/usuarios/${id}`, { metodo: 'PUT', datos })
    actualizarPerfil(usuario)
  }
  return (<>
    <h1>Editar usuario</h1>
    <EstadoConsulta {...consulta} />
    {consulta.datos && <FormularioUsuario key={consulta.datos.id} usuario={consulta.datos} guardar={guardar} />}
    <Link to="/admin/usuarios" className="d-inline-block mt-3">Volver a usuarios</Link>
  </>)
}
