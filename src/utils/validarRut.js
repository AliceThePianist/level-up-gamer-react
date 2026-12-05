export function normalizarRut(rut) {
  return typeof rut === 'string' ? rut.trim().replace(/[.-]/g, '').toUpperCase() : ''
}

export function esRutValido(rut) {
  const normalizado = normalizarRut(rut)
  if (!/^[1-9]\d{5,7}[\dK]$/.test(normalizado)) return false
  const cuerpo = normalizado.slice(0, -1)
  let suma = 0
  let factor = 2
  for (let indice = cuerpo.length - 1; indice >= 0; indice -= 1) {
    suma += Number(cuerpo[indice]) * factor
    factor = factor === 7 ? 2 : factor + 1
  }
  const resto = 11 - suma % 11
  const verificador = resto === 11 ? '0' : resto === 10 ? 'K' : String(resto)
  return normalizado.at(-1) === verificador
}
