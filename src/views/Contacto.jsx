import { Button, Container } from 'react-bootstrap'

export default function Contacto() {
  return (<main id="contenido" tabIndex={-1} className="seccion fondo-suave"><Container>
    <h1>Contacto</h1><p className="lead">Consultas sobre productos y pedidos de Level-Up Gamer.</p>
    <p>Correo de contacto: <a href="mailto:contacto@levelupgamer.cl">contacto@levelupgamer.cl</a></p>
    <h2 className="h4">Prepara tu consulta</h2>
    <p>Si consultas por un producto, incluye su nombre y código. Para consultar un pedido, indica su número. No compartas contraseñas ni códigos de acceso.</p>
    <Button variant="success" href="mailto:contacto@levelupgamer.cl?subject=Consulta%20Level-Up%20Gamer">Abrir correo</Button>
    <p className="small text-secondary mt-3">Se abrirá la aplicación de correo configurada en tu dispositivo.</p>
  </Container></main>)
}
