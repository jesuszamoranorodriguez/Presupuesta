const LETRAS_NIF = "TRWAGMYFPDXBNJZSQVHLCKE";

export const MAX_NIF = 20;
export const MAX_TELEFONO = 30;
export const MAX_NOMBRE = 160;
export const MAX_DIRECCION = 200;
export const MAX_CIUDAD = 120;

function normalizar(valor: string): string {
  return valor.trim().toUpperCase().replace(/[\s-]/g, "");
}

export function esTelefonoValido(valor: string): boolean {
  const v = valor.trim();
  if (v === "") return true;
  return /^[+\d\s]+$/.test(v) && /\d/.test(v);
}

export function esNifNieValido(valor: string): boolean {
  const v = normalizar(valor);
  const m = v.match(/^([XYZ]?)(\d{7,8})([A-Z])$/);
  if (!m) return false;
  const [, prefijo, numeros, letra] = m;
  let base = numeros;
  if (prefijo === "X") base = "0" + numeros;
  else if (prefijo === "Y") base = "1" + numeros;
  else if (prefijo === "Z") base = "2" + numeros;
  else if (numeros.length !== 8) return false;

  const numero = Number(base);
  if (!Number.isFinite(numero)) return false;
  return LETRAS_NIF[numero % 23] === letra;
}

export function esCifValido(valor: string): boolean {
  const v = normalizar(valor);
  const m = v.match(/^([ABCDEFGHJNPQRSUVW])(\d{7})([0-9A-J])$/);
  if (!m) return false;
  const [, tipo, numeros, control] = m;
  const digitos = numeros.split("").map(Number);
  let sumaPares = 0;
  let sumaImpares = 0;
  for (let i = 0; i < digitos.length; i++) {
    if (i % 2 === 0) {
      // posiciones impares (1-based): 1,3,5,7
      const prod = digitos[i] * 2;
      sumaImpares += Math.floor(prod / 10) + (prod % 10);
    } else {
      sumaPares += digitos[i];
    }
  }
  const total = sumaPares + sumaImpares;
  const unidad = (10 - (total % 10)) % 10;
  const letraControl = "JABCDEFGHI"[unidad];
  const controlEsDigito = /[0-9]/.test(control);
  const controlEsLetra = /[A-J]/.test(control);

  // Tipos que exigen letra, dígito o ambos
  const exigeLetra = /[PQRSNW]/.test(tipo);
  const exigeDigito = /[ABEH]/.test(tipo);
  if (exigeLetra) return controlEsLetra && control === letraControl;
  if (exigeDigito) return controlEsDigito && Number(control) === unidad;
  return (controlEsDigito && Number(control) === unidad) || (controlEsLetra && control === letraControl);
}

export function esDocumentoFiscalValido(valor: string): boolean {
  const v = valor.trim();
  if (v === "") return true;
  return esNifNieValido(v) || esCifValido(v);
}

export function mensajeDocumentoFiscalInvalido(valor: string): string | null {
  const v = valor.trim();
  if (v === "") return null;
  if (v.length < 5 || v.length > MAX_NIF) return "El NIF/CIF no parece válido.";
  if (!esDocumentoFiscalValido(v)) return "El NIF/CIF no es válido. Revisa el número y la letra de control.";
  return null;
}

export function mensajeTelefonoInvalido(valor: string): string | null {
  const v = valor.trim();
  if (v === "") return null;
  if (v.length > MAX_TELEFONO) return "El teléfono es demasiado largo.";
  if (!esTelefonoValido(v)) return "El teléfono solo puede contener dígitos, espacios y +.";
  return null;
}
