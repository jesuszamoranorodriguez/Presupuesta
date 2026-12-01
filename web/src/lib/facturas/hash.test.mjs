import assert from "node:assert/strict";
import test from "node:test";

import { canonicalFactura, hashFactura } from "./hash.mjs";

test("genera un hash SHA-256 hex de 64 caracteres", () => {
  const hash = hashFactura({
    nifEmisor: "12345678Z",
    serie: "F",
    numero: 1,
    fechaEmision: "2026-12-01",
    baseImponible: 100,
    cuotaIva: 21,
    total: 121,
    hashAnterior: "",
  });

  assert.match(hash, /^[a-f0-9]{64}$/);
});

test("encadena el hash con la factura anterior", () => {
  const primera = hashFactura({
    nifEmisor: "12345678Z",
    serie: "F",
    numero: 1,
    fechaEmision: "2026-12-01",
    baseImponible: 100,
    cuotaIva: 21,
    total: 121,
    hashAnterior: "",
  });

  const segunda = hashFactura({
    nifEmisor: "12345678Z",
    serie: "F",
    numero: 2,
    fechaEmision: "2026-12-02",
    baseImponible: 200,
    cuotaIva: 42,
    total: 242,
    hashAnterior: primera,
  });

  const segundaSinCadena = hashFactura({
    nifEmisor: "12345678Z",
    serie: "F",
    numero: 2,
    fechaEmision: "2026-12-02",
    baseImponible: 200,
    cuotaIva: 42,
    total: 242,
    hashAnterior: "",
  });

  assert.notEqual(primera, segunda);
  assert.notEqual(segunda, segundaSinCadena);
  assert.equal(
    canonicalFactura({
      nifEmisor: "12345678Z",
      serie: "F",
      numero: 2,
      fechaEmision: "2026-12-02",
      baseImponible: 200,
      cuotaIva: 42,
      total: 242,
      hashAnterior: primera,
    }).endsWith(`|${primera}`),
    true,
  );
});

test("el hash es determinista para los mismos datos", () => {
  const datos = {
    nifEmisor: "B12345678",
    serie: "A",
    numero: 7,
    fechaEmision: "2026-01-15",
    baseImponible: 253,
    cuotaIva: 53.13,
    total: 306.13,
    hashAnterior: "abc123",
  };

  assert.equal(hashFactura(datos), hashFactura(datos));
});
