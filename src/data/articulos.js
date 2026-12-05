import computador from '../assets/images/blog-computador.jpg'
import espacio from '../assets/images/blog-espacio-gamer.jpg'

export const articulos = [
  {
    slug: 'primer-computador-gamer', titulo: 'Cómo elegir tu primer computador gamer',
    resumen: 'Define tus necesidades y revisa la compatibilidad antes de elegir un equipo.',
    imagen: computador, alternativo: 'Componentes de un computador gamer sobre un escritorio',
    secciones: [
      ['Empieza por tus juegos', 'Anota los títulos que quieres utilizar y consulta sus requisitos recomendados en la página del desarrollador. Define también si usarás el computador para estudiar, editar contenido o transmitir partidas. Esto da un punto de partida concreto para comparar equipos.'],
      ['Establece un presupuesto completo', 'Considera el equipo, la pantalla y los periféricos que realmente necesitas. Separa lo imprescindible de lo que puedes incorporar después. Una lista ayuda a comparar alternativas con el mismo criterio.'],
      ['Comprueba los componentes', 'Revisa procesador, tarjeta gráfica, memoria y almacenamiento. Si eliges piezas por separado, verifica su compatibilidad con la placa madre y el espacio del gabinete. Consulta las especificaciones del fabricante antes de decidir.'],
      ['Conserva la información', 'Guarda las fichas técnicas y el detalle de cada alternativa. Compara sus características con tu lista inicial y evita decidir solamente por la apariencia del gabinete.'],
    ],
    fuente: 'https://www.intel.com/content/www/us/en/gaming/resources/how-to-build-a-gaming-pc.html',
  },
  {
    slug: 'organizar-espacio-de-juego', titulo: 'Consejos para mejorar tu espacio de juego',
    resumen: 'Organiza tu escritorio y tus accesorios según cómo los utilizas.',
    imagen: espacio, alternativo: 'Espacio de juego con escritorio pantallas y accesorios',
    secciones: [
      ['Observa tu rutina', 'Antes de cambiar el escritorio, identifica qué objetos utilizas en cada sesión. Anota qué necesitas para estudiar y qué necesitas para jugar. Mantener ambos usos presentes evita llenar el espacio con accesorios que no cumplen una función.'],
      ['Distribuye por frecuencia de uso', 'Ubica los controles y accesorios habituales donde puedas encontrarlos fácilmente. Guarda los cables de repuesto y las cajas en otro lugar. Reserva una superficie libre para el teclado, el mouse o una partida de mesa.'],
      ['Identifica y ordena', 'Etiqueta los cables para reconocer a qué dispositivo pertenecen y evita que queden atravesados en zonas de paso. Conserva juntos los accesorios de cada equipo, sin forzar sus conectores. Consulta el manual del fabricante antes de limpiar un dispositivo.'],
      ['Revisa después de usarlo', 'Al terminar una sesión, devuelve cada objeto a su lugar y anota qué distribución funcionó mejor. Haz cambios pequeños y evalúa si facilitan tus actividades. Una organización útil puede ser sencilla y aprovechar lo que ya tienes.'],
    ],
  },
]
