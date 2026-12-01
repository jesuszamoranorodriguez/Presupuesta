import assert from "node:assert/strict";
import test from "node:test";

import {
  esCifValido,
  esDocumentoFiscalValido,
  esNifNieValido,
  esTelefonoValido,
} from "./documentos.mjs";

test("NIF válido con letra de control", () => {
  assert.equal(esNifNieValido("12345678Z"), true);
  assert.equal(esNifNieValido("00000000T"), true);
});

test("NIF inválido por letra de control", () => {
  assert.equal(esNifNieValido("12345678A"), false);
});

test("NIE válido con letra de control", () => {
  assert.equal(esNifNieValido("X1234567L"), true);
  assert.equal(esNifNieValido("Z1234567R"), true);
  assert.equal(esNifNieValido("Y1234567X"), true);
  assert.equal(esNifNieValido("Y1234567A"), false);
});

test("CIF válido", () => {
  assert.equal(esCifValido("A58818501"), true);
  assert.equal(esCifValido("B12345674"), true);
});

test("CIF inválido", () => {
  assert.equal(esCifValido("A58818502"), false);
  assert.equal(esCifValido("12345678Z"), false);
});

test("documento fiscal acepta NIF/NIE/CIF válidos y vacío", () => {
  assert.equal(esDocumentoFiscalValido("12345678Z"), true);
  assert.equal(esDocumentoFiscalValido("X1234567L"), true);
  assert.equal(esDocumentoFiscalValido("A58818501"), true);
  assert.equal(esDocumentoFiscalValido(""), true);
  assert.equal(esDocumentoFiscalValido("123INVALIDO"), false);
});

test("teléfono válido: dígitos, espacios y +", () => {
  assert.equal(esTelefonoValido(""), true);
  assert.equal(esTelefonoValido("+34 600 123 456"), true);
  assert.equal(esTelefonoValido("910654321"), true);
});

test("teléfono inválido: letras u otros caracteres", () => {
  assert.equal(esTelefonoValido("abc-letras"), false);
  assert.equal(esTelefonoValido("600-123-456"), false);
});
