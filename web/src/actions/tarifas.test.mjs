import assert from "node:assert/strict";
import test from "node:test";

/**
 * Tests de la lógica de conversión de filtros para listarTarifas.
 * Estas funciones se copian aquí para testearlas independientemente.
 */

function normalizarFiltro(valor) {
  if (valor === null || valor === "") return undefined;
  return String(valor);
}

function parsearSoloActivas(valor) {
  if (valor === null || valor === undefined) return true;
  const str = String(valor).toLowerCase();
  if (str === "false") return false;
  if (str === "true" || str === "on") return true;
  return true;
}

function parsearBooleanoOpcional(valor) {
  if (valor === null || valor === undefined) return undefined;
  const str = String(valor).toLowerCase();
  if (str === "false") return false;
  if (str === "true" || str === "on") return true;
  return undefined;
}

// Mock simple de FormData para tests
function crearMockFormData() {
  const data = new Map();

  return {
    append(key, value) {
      data.set(key, value);
    },
    get(key) {
      return data.get(key) ?? null;
    }
  };
}

test("normalizarFiltro: null → undefined", () => {
  assert.equal(normalizarFiltro(null), undefined);
});

test("normalizarFiltro: cadena vacía → undefined", () => {
  assert.equal(normalizarFiltro(""), undefined);
});

test("normalizarFiltro: valor válido → string", () => {
  assert.equal(normalizarFiltro("Km"), "Km");
  assert.equal(normalizarFiltro("material"), "material");
});

test("parsearSoloActivas: ausente/null → true (por defecto)", () => {
  assert.equal(parsearSoloActivas(null), true);
  assert.equal(parsearSoloActivas(undefined), true);
});

test("parsearSoloActivas: 'on' → true", () => {
  assert.equal(parsearSoloActivas("on"), true);
});

test("parsearSoloActivas: 'true' → true", () => {
  assert.equal(parsearSoloActivas("true"), true);
});

test("parsearSoloActivas: 'false' → false", () => {
  assert.equal(parsearSoloActivas("false"), false);
});

test("parsearSoloActivas: otros valores → true", () => {
  assert.equal(parsearSoloActivas("1"), true);
  assert.equal(parsearSoloActivas("yes"), true);
});

test("parsearBooleanoOpcional: ausente/null → undefined", () => {
  assert.equal(parsearBooleanoOpcional(null), undefined);
  assert.equal(parsearBooleanoOpcional(undefined), undefined);
});

test("parsearBooleanoOpcional: 'on' → true", () => {
  assert.equal(parsearBooleanoOpcional("on"), true);
});

test("parsearBooleanoOpcional: 'true' → true", () => {
  assert.equal(parsearBooleanoOpcional("true"), true);
});

test("parsearBooleanoOpcional: 'false' → false", () => {
  assert.equal(parsearBooleanoOpcional("false"), false);
});

test("Integración: listarTarifas sin filtros", () => {
  const formData = crearMockFormData();
  // Sin ningún campo

  const busqueda = normalizarFiltro(formData.get("busqueda"));
  const tipo = normalizarFiltro(formData.get("tipo"));
  const solo_activas = parsearSoloActivas(formData.get("solo_activas"));
  const pagina = normalizarFiltro(formData.get("pagina"));
  const por_pagina = normalizarFiltro(formData.get("por_pagina"));

  assert.equal(busqueda, undefined);
  assert.equal(tipo, undefined);
  assert.equal(solo_activas, true); // por defecto true
  assert.equal(pagina, undefined); // se usará default 1 en Zod
  assert.equal(por_pagina, undefined); // se usará default 20 en Zod
});

test("Integración: listarTarifas solo búsqueda", () => {
  const formData = crearMockFormData();
  formData.append("busqueda", "Km");

  const busqueda = normalizarFiltro(formData.get("busqueda"));
  const tipo = normalizarFiltro(formData.get("tipo"));
  const solo_activas = parsearSoloActivas(formData.get("solo_activas"));

  assert.equal(busqueda, "Km");
  assert.equal(tipo, undefined);
  assert.equal(solo_activas, true);
});

test("Integración: listarTarifas solo tipo", () => {
  const formData = crearMockFormData();
  formData.append("tipo", "material");

  const busqueda = normalizarFiltro(formData.get("busqueda"));
  const tipo = normalizarFiltro(formData.get("tipo"));
  const solo_activas = parsearSoloActivas(formData.get("solo_activas"));

  assert.equal(busqueda, undefined);
  assert.equal(tipo, "material");
  assert.equal(solo_activas, true);
});

test("Integración: listarTarifas solo_activas=false", () => {
  const formData = crearMockFormData();
  formData.append("solo_activas", "false");

  const solo_activas = parsearSoloActivas(formData.get("solo_activas"));

  assert.equal(solo_activas, false);
});

test("Integración: listarTarifas solo_activas=on (checkbox marcado)", () => {
  const formData = crearMockFormData();
  formData.append("solo_activas", "on");

  const solo_activas = parsearSoloActivas(formData.get("solo_activas"));

  assert.equal(solo_activas, true);
});

test("Integración: editarTarifa activa ausente → undefined", () => {
  const formData = crearMockFormData();
  // No se envía activa

  const activaEdit = parsearBooleanoOpcional(formData.get("activa"));

  assert.equal(activaEdit, undefined);
});

test("Integración: editarTarifa activa=on → true", () => {
  const formData = crearMockFormData();
  formData.append("activa", "on");

  const activaEdit = parsearBooleanoOpcional(formData.get("activa"));

  assert.equal(activaEdit, true);
});

test("Integración: editarTarifa activa=false → false", () => {
  const formData = crearMockFormData();
  formData.append("activa", "false");

  const activaEdit = parsearBooleanoOpcional(formData.get("activa"));

  assert.equal(activaEdit, false);
});