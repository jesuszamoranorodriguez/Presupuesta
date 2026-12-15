import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";

/**
 * Tests de las funciones de filtrado y resumen de presupuestos
 * (presupuestos-filtros). Las funciones se copian aquí para testearlas
 * independientemente, siguiendo la convención de los tests .mjs del proyecto.
 */

// --- Copia de funciones desde presupuestos-filtros.ts ---

const sinValor = (valor) =>
  valor === null || valor === "" ? undefined : valor;

const esquemaParametrosPresupuestos = z.object({
  q: z.preprocess(sinValor, z.string().trim().max(80).optional()).optional(),
  estado: z
    .preprocess(sinValor, z.string().trim().optional())
    .optional()
    .refine(
      (valor) => valor === undefined || ["borrador", "revisado", "enviado", "aceptado", "rechazado", "caducado", "facturado"].includes(valor),
      "Estado no válido.",
    ),
  sort: z
    .preprocess(sinValor, z.string().trim().optional())
    .optional()
    .refine(
      (valor) => valor === undefined || ["creado_en", "total"].includes(valor),
      "Campo de ordenación no válido.",
    ),
  direction: z
    .preprocess(sinValor, z.string().trim().optional())
    .optional()
    .refine(
      (valor) => valor === undefined || ["asc", "desc"].includes(valor),
      "Dirección de ordenación no válida.",
    ),
});

function validarParametrosPresupuestos(datos) {
  const resultado = esquemaParametrosPresupuestos.safeParse(datos);
  if (!resultado.success) {
    return {};
  }
  return resultado.data;
}

function sanearBusqueda(valor) {
  if (!valor) {
    return undefined;
  }
  const limpio = valor.trim().slice(0, 80).replace(/[,()"]/g, " ").trim();
  return limpio.length > 0 ? limpio : undefined;
}

async function resumenCifras(supabase, alcance) {
  let consulta = supabase.from("presupuestos").select("estado, total");

  const filtros = [];
  if (alcance.q) {
    filtros.push(`titulo.ilike.%${alcance.q}%`);
  }
  if (alcance.clientesIds.length) {
    filtros.push(`cliente_id.in.(${alcance.clientesIds.join(",")})`);
  }
  if (filtros.length) {
    consulta = consulta.or(filtros.join(","));
  }

  const { data: filas } = await consulta;

  const totales = { enviado: 0, aceptado: 0, facturado: 0 };
  for (const fila of filas ?? []) {
    const estado = String(fila.estado ?? "");
    const total = Number(fila.total ?? 0);
    if (estado in totales) {
      totales[estado] += total;
    }
  }

  return {
    pendienteRespuesta: totales.enviado,
    aceptadoSinFacturar: totales.aceptado,
    facturado: totales.facturado,
  };
}

// --- Tests: validarParametrosPresupuestos ---

test("validarParametrosPresupuestos: parámetros válidos se pasan tal cual", () => {
  const resultado = validarParametrosPresupuestos({
    q: "fuga agua",
    estado: "enviado",
    sort: "total",
    direction: "asc",
  });

  assert.deepEqual(resultado, {
    q: "fuga agua",
    estado: "enviado",
    sort: "total",
    direction: "asc",
  });
});

test("validarParametrosPresupuestos: null y cadena vacía se convierten en undefined (campos opcionales presentes como undefined)", () => {
  const resultado = validarParametrosPresupuestos({
    q: "",
    estado: null,
    sort: "",
    direction: null,
  });

  assert.deepEqual(resultado, {
    q: undefined,
    estado: undefined,
    sort: undefined,
    direction: undefined,
  });
});

test("validarParametrosPresupuestos: estado inválido se ignora (devuelve vacío)", () => {
  const resultado = validarParametrosPresupuestos({
    estado: "no_es_estado",
  });

  assert.deepEqual(resultado, {});
});

test("validarParametrosPresupuestos: sort inválido se ignora (devuelve vacío)", () => {
  const resultado = validarParametrosPresupuestos({
    sort: "nombre",
  });

  assert.deepEqual(resultado, {});
});

test("validarParametrosPresupuestos: direction inválido se ignora (devuelve vacío)", () => {
  const resultado = validarParametrosPresupuestos({
    direction: "lateral",
  });

  assert.deepEqual(resultado, {});
});

test("validarParametrosPresupuestos: q superior a 80 caracteres se rechaza (devuelve vacío)", () => {
  const resultado = validarParametrosPresupuestos({
    q: "a".repeat(81),
  });

  assert.deepEqual(resultado, {});
});

test("validarParametrosPresupuestos: q de exactamente 80 caracteres es válido", () => {
  const resultado = validarParametrosPresupuestos({
    q: "a".repeat(80),
  });

  assert.equal(resultado.q, "a".repeat(80));
});

test("validarParametrosPresupuestos: sin parámetros devuelve objeto vacío", () => {
  const resultado = validarParametrosPresupuestos({});

  assert.deepEqual(resultado, {});
});

// --- Tests: sanearBusqueda ---

test("sanearBusqueda: undefined devuelve undefined", () => {
  assert.equal(sanearBusqueda(undefined), undefined);
});

test("sanearBusqueda: null devuelve undefined", () => {
  assert.equal(sanearBusqueda(null), undefined);
});

test("sanearBusqueda: cadena vacía devuelve undefined", () => {
  assert.equal(sanearBusqueda(""), undefined);
});

test("sanearBusqueda: solo espacios devuelve undefined", () => {
  assert.equal(sanearBusqueda("   "), undefined);
});

test("sanearBusqueda: recorta a 80 caracteres", () => {
  const entrada = "a".repeat(100);
  const salida = sanearBusqueda(entrada);
  assert.equal(salida.length, 80);
});

test("sanearBusqueda: elimina caracteres problemáticos , ( ) \" (espacios múltiples donde estaban)", () => {
  const salida = sanearBusqueda("fuga (de agua), en \"cocina\"");
  assert.equal(salida, "fuga  de agua   en  cocina");
});

test("sanearBusqueda: recorta y elimina caracteres, dejando resultado válido", () => {
  const salida = sanearBusqueda("  fuga de agua  ");
  assert.equal(salida, "fuga de agua");
});

// --- Tests: resumenCifras ---

function crearSupabaseMokeado(filas) {
  return {
    from: () => ({
      select: () => ({
        or: () => ({ data: filas, error: null }),
        eq: () => ({ data: filas, error: null }),
        order: () => ({ data: filas, error: null }),
        data: filas,
        error: null,
      }),
    }),
  };
}

test("resumenCifras: suma enviada como pendiente, aceptado y facturado", async () => {
  const filas = [
    { estado: "enviado", total: 100 },
    { estado: "enviado", total: 50 },
    { estado: "aceptado", total: 200 },
    { estado: "facturado", total: 300 },
    { estado: "borrador", total: 70 },
  ];

  const supabase = crearSupabaseMokeado(filas);
  const resumen = await resumenCifras(supabase, {
    estado: undefined,
    q: undefined,
    clientesIds: [],
  });

  assert.equal(resumen.pendienteRespuesta, 150);
  assert.equal(resumen.aceptadoSinFacturar, 200);
  assert.equal(resumen.facturado, 300);
});

test("resumenCifras: sin filas devuelve ceros", async () => {
  const supabase = crearSupabaseMokeado([]);
  const resumen = await resumenCifras(supabase, {
    estado: undefined,
    q: undefined,
    clientesIds: [],
  });

  assert.equal(resumen.pendienteRespuesta, 0);
  assert.equal(resumen.aceptadoSinFacturar, 0);
  assert.equal(resumen.facturado, 0);
});

test("resumenCifras: aplica filtro de búsqueda por título", async () => {
  const filas = [
    { estado: "enviado", total: 100, titulo: "Fuga de agua" },
    { estado: "enviado", total: 50, titulo: "Cambio de cerradura" },
  ];

  const supabase = {
    from: () => ({
      select: () => ({
        or: () => {
          const coincide = filas.some((f) =>
            f.titulo.toLowerCase().includes("fuga".toLowerCase()),
          );
          return { data: coincide ? [filas[0]] : [], error: null };
        },
        data: filas,
        error: null,
      }),
    }),
  };

  const resumen = await resumenCifras(supabase, {
    estado: undefined,
    q: "fuga",
    clientesIds: [],
  });

  assert.equal(resumen.pendienteRespuesta, 100);
});

test("resumenCifras: aplica filtro por cliente_id", async () => {
  const filas = [
    { estado: "aceptado", total: 200, cliente_id: "c1" },
    { estado: "aceptado", total: 300, cliente_id: "c2" },
  ];

  const supabase = {
    from: () => ({
      select: () => ({
        or: () => {
          return {
            data: filas.filter((f) => f.cliente_id === "c1"),
            error: null,
          };
        },
        data: filas,
        error: null,
      }),
    }),
  };

  const resumen = await resumenCifras(supabase, {
    estado: undefined,
    q: undefined,
    clientesIds: ["c1"],
  });

  assert.equal(resumen.aceptadoSinFacturar, 200);
});

test("resumenCifras: ignora estados que no son enviado/aceptado/facturado", async () => {
  const filas = [
    { estado: "borrador", total: 100 },
    { estado: "revisado", total: 50 },
    { estado: "rechazado", total: 30 },
    { estado: "caducado", total: 20 },
  ];

  const supabase = crearSupabaseMokeado(filas);
  const resumen = await resumenCifras(supabase, {
    estado: undefined,
    q: undefined,
    clientesIds: [],
  });

  assert.equal(resumen.pendienteRespuesta, 0);
  assert.equal(resumen.aceptadoSinFacturar, 0);
  assert.equal(resumen.facturado, 0);
});
