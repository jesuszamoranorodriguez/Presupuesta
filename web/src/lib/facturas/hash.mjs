import { createHash } from "node:crypto";

function importe(valor) {
  return Number(valor).toFixed(2);
}

export function canonicalFactura(datos) {
  return [
    String(datos.nifEmisor).trim(),
    datos.serie,
    String(datos.numero),
    datos.fechaEmision,
    importe(datos.baseImponible),
    importe(datos.cuotaIva),
    importe(datos.total),
    datos.hashAnterior,
  ].join("|");
}

export function hashFactura(datos) {
  return createHash("sha256").update(canonicalFactura(datos)).digest("hex");
}
