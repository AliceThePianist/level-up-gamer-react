import { Container } from 'react-bootstrap'
import { Link } from 'react-router-dom'

export default function Nosotros() {
  return (<main id="contenido" tabIndex={-1} className="seccion fondo-suave"><Container>
    <p className="etiqueta">LEVEL-UP GAMER</p><h1>Nosotros</h1>
    <p className="lead">Un espacio para encontrar juegos, equipos y accesorios para tu próxima partida.</p>
    <h2 className="h4">Nuestra propuesta</h2>
    <p>Reunimos el catálogo por categorías para que puedas revisar características, precios y disponibilidad antes de registrar un pedido. Cada producto tiene un detalle con su información y stock.</p>
    <h2 className="h4">Tu cuenta y tus pedidos</h2>
    <p>Con una cuenta de cliente puedes administrar tu perfil y consultar el historial y estado de tus pedidos. Las cuentas Duoc elegibles reciben un 20% de descuento, indicado en el resumen antes de confirmar.</p>
    <p><Link to="/productos">Explorar productos</Link> · <Link to="/contacto">Contactar con Level-Up Gamer</Link></p>
  </Container></main>)
}
