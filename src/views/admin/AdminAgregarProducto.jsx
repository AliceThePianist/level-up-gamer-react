import FormularioProducto from '../../components/FormularioProducto'

export default function AdminAgregarProducto({ agregarProducto, subirImagen, categorias }) {
  return <FormularioProducto guardarProducto={agregarProducto} subirImagen={subirImagen} categorias={categorias} />
}
