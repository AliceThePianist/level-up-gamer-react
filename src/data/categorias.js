export const categoriasBase = ['Juegos de Mesa', 'Accesorios', 'Consolas', 'Computadores Gamers',
  'Sillas Gamers', 'Mouse', 'Mousepad', 'Poleras Personalizadas', 'Polerones Gamers', 'Servicio Técnico']

export function categoriasDelCatalogo(productos) {
  return [...new Set([...categoriasBase, ...productos.map((producto) => producto.categoria)])].sort()
}
