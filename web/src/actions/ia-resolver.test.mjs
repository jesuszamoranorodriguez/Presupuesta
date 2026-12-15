import assert from "node:assert/strict";
import test from "node:test";

/**
 * Tests unitarios de la función resolverTarifaPartida.
 * Esta función se copia aquí para testearla independientemente del código de producción.
 * La implementación original está en web/src/actions/ia.ts
 */

const TIPOS_PARTIDA = ["material", "mano_obra", "maquinaria", "transporte", "servicio", "otro"];

/**
 * Simula la respuesta de Supabase para tests
 */
function crearMockSupabase(tarifas = []) {
  return {
    from: (tabla) => {
      if (tabla !== "tarifas") {
        throw new Error(`Tabla no soportada en mock: ${tabla}`);
      }
      return {
        select: () => ({
          eq: (campo, valor) => ({
            maybeSingle: async () => {
              if (campo === "id") {
                const tarifa = tarifas.find((t) => t.id === valor);
                if (tarifa) {
                  return { data: tarifa, error: null };
                }
                return { data: null, error: null };
              }
              return { data: null, error: null };
            },
          }),
        }),
      };
    },
  };
}

/**
 * Implementación de resolverTarifaPartida copiada de ia.ts para tests
 */
async function resolverTarifaPartida(supabase, userId, partida) {
  // Si no hay tarifa_id, es una estimación normal de IA
  if (!partida.tarifa_id) {
    return {
      precio_unitario: partida.precio_unitario,
      origen: "ia",
      confianza: partida.confianza,
      tarifa_id: null,
    };
  }

  // Buscar la tarifa
  const { data: tarifa, error } = await supabase
    .from("tarifas")
    .select("id, precio_sin_iva, activa, propietario_id")
    .eq("id", partida.tarifa_id)
    .maybeSingle();

  // Si no existe, no es del profesional, o está inactiva -> ignorar y tratar como IA
  if (error || !tarifa || tarifa.propietario_id !== userId || !tarifa.activa) {
    return {
      precio_unitario: partida.precio_unitario,
      origen: "ia",
      confianza: partida.confianza,
      tarifa_id: null,
    };
  }

  // Tarifa válida: usar su precio, origen catalogo, confianza alta
  return {
    precio_unitario: Number(tarifa.precio_sin_iva),
    origen: "catalogo",
    confianza: "alto",
    tarifa_id: tarifa.id,
  };
}

/**
 * Crea una partida propuesta válida para tests
 */
function crearPartidaValida(sobrescrituras = {}) {
  return {
    tipo: "material",
    descripcion: "Cartucho grifo monomando",
    cantidad: 1,
    unidad: "ud",
    precio_unitario: 15.5,
    confianza: "medio",
    ...sobrescrituras,
  };
}

const USUARIO_1 = "11111111-1111-1111-1111-111111111111";
const USUARIO_2 = "22222222-2222-2222-2222-222222222222";
const TARIFA_VALIDA_ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const TARIFA_INACTIVA_ID = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const TARIFA_AJENA_ID = "cccccccc-cccc-cccc-cccc-cccccccccccc";
const TARIFA_INEXISTENTE_ID = "dddddddd-dddd-dddd-dddd-dddddddddddd";

test("resolverTarifaPartida: sin tarifa_id → devuelve datos de IA originales", async () => {
  const supabase = crearMockSupabase();
  const partida = crearPartidaValida({ tarifa_id: undefined });

  const resultado = await resolverTarifaPartida(supabase, USUARIO_1, partida);

  assert.equal(resultado.origen, "ia");
  assert.equal(resultado.confianza, "medio");
  assert.equal(resultado.precio_unitario, 15.5);
  assert.equal(resultado.tarifa_id, null);
});

test("resolverTarifaPartida: tarifa_id null → devuelve datos de IA originales", async () => {
  const supabase = crearMockSupabase();
  const partida = crearPartidaValida({ tarifa_id: null });

  const resultado = await resolverTarifaPartida(supabase, USUARIO_1, partida);

  assert.equal(resultado.origen, "ia");
  assert.equal(resultado.confianza, "medio");
  assert.equal(resultado.precio_unitario, 15.5);
  assert.equal(resultado.tarifa_id, null);
});

test("resolverTarifaPartida: tarifa_id válido, activa y del profesional → usa precio catálogo", async () => {
  const tarifas = [
    {
      id: TARIFA_VALIDA_ID,
      precio_sin_iva: 25.0,
      activa: true,
      propietario_id: USUARIO_1,
    },
  ];
  const supabase = crearMockSupabase(tarifas);
  const partida = crearPartidaValida({ tarifa_id: TARIFA_VALIDA_ID, precio_unitario: 15.5 });

  const resultado = await resolverTarifaPartida(supabase, USUARIO_1, partida);

  assert.equal(resultado.origen, "catalogo");
  assert.equal(resultado.confianza, "alto");
  assert.equal(resultado.precio_unitario, 25.0);
  assert.equal(resultado.tarifa_id, TARIFA_VALIDA_ID);
});

test("resolverTarifaPartida: tarifa_id inexistente → ignora y usa IA", async () => {
  const supabase = crearMockSupabase([]);
  const partida = crearPartidaValida({ tarifa_id: TARIFA_INEXISTENTE_ID, precio_unitario: 15.5 });

  const resultado = await resolverTarifaPartida(supabase, USUARIO_1, partida);

  assert.equal(resultado.origen, "ia");
  assert.equal(resultado.confianza, "medio");
  assert.equal(resultado.precio_unitario, 15.5);
  assert.equal(resultado.tarifa_id, null);
});

test("resolverTarifaPartida: tarifa_id de otro profesional (ajena) → ignora y usa IA", async () => {
  const tarifas = [
    {
      id: TARIFA_AJENA_ID,
      precio_sin_iva: 30.0,
      activa: true,
      propietario_id: USUARIO_2, // Otro usuario
    },
  ];
  const supabase = crearMockSupabase(tarifas);
  const partida = crearPartidaValida({ tarifa_id: TARIFA_AJENA_ID, precio_unitario: 15.5 });

  const resultado = await resolverTarifaPartida(supabase, USUARIO_1, partida);

  assert.equal(resultado.origen, "ia");
  assert.equal(resultado.confianza, "medio");
  assert.equal(resultado.precio_unitario, 15.5);
  assert.equal(resultado.tarifa_id, null);
});

test("resolverTarifaPartida: tarifa_id inactiva → ignora y usa IA", async () => {
  const tarifas = [
    {
      id: TARIFA_INACTIVA_ID,
      precio_sin_iva: 20.0,
      activa: false, // Inactiva
      propietario_id: USUARIO_1,
    },
  ];
  const supabase = crearMockSupabase(tarifas);
  const partida = crearPartidaValida({ tarifa_id: TARIFA_INACTIVA_ID, precio_unitario: 15.5 });

  const resultado = await resolverTarifaPartida(supabase, USUARIO_1, partida);

  assert.equal(resultado.origen, "ia");
  assert.equal(resultado.confianza, "medio");
  assert.equal(resultado.precio_unitario, 15.5);
  assert.equal(resultado.tarifa_id, null);
});

test("resolverTarifaPartida: tarifa válida con confianza 'bajo' → eleva a 'alto'", async () => {
  const tarifas = [
    {
      id: TARIFA_VALIDA_ID,
      precio_sin_iva: 25.0,
      activa: true,
      propietario_id: USUARIO_1,
    },
  ];
  const supabase = crearMockSupabase(tarifas);
  const partida = crearPartidaValida({
    tarifa_id: TARIFA_VALIDA_ID,
    precio_unitario: 15.5,
    confianza: "bajo",
  });

  const resultado = await resolverTarifaPartida(supabase, USUARIO_1, partida);

  assert.equal(resultado.origen, "catalogo");
  assert.equal(resultado.confianza, "alto"); // Se eleva a alto
  assert.equal(resultado.precio_unitario, 25.0);
});

test("resolverTarifaPartida: tarifa válida con confianza 'alto' → mantiene 'alto'", async () => {
  const tarifas = [
    {
      id: TARIFA_VALIDA_ID,
      precio_sin_iva: 25.0,
      activa: true,
      propietario_id: USUARIO_1,
    },
  ];
  const supabase = crearMockSupabase(tarifas);
  const partida = crearPartidaValida({
    tarifa_id: TARIFA_VALIDA_ID,
    precio_unitario: 15.5,
    confianza: "alto",
  });

  const resultado = await resolverTarifaPartida(supabase, USUARIO_1, partida);

  assert.equal(resultado.origen, "catalogo");
  assert.equal(resultado.confianza, "alto");
  assert.equal(resultado.precio_unitario, 25.0);
});

test("resolverTarifaPartida: diferentes tipos de partida con tarifa válida", async () => {
  const tarifas = [
    {
      id: TARIFA_VALIDA_ID,
      precio_sin_iva: 45.0,
      activa: true,
      propietario_id: USUARIO_1,
    },
  ];
  const supabase = crearMockSupabase(tarifas);

  for (const tipo of TIPOS_PARTIDA) {
    const partida = crearPartidaValida({
      tipo,
      tarifa_id: TARIFA_VALIDA_ID,
      precio_unitario: 15.5,
    });

    const resultado = await resolverTarifaPartida(supabase, USUARIO_1, partida);

    assert.equal(resultado.origen, "catalogo", `Fallo con tipo ${tipo}`);
    assert.equal(resultado.confianza, "alto", `Fallo con tipo ${tipo}`);
    assert.equal(resultado.precio_unitario, 45.0, `Fallo con tipo ${tipo}`);
    assert.equal(resultado.tarifa_id, TARIFA_VALIDA_ID, `Fallo con tipo ${tipo}`);
  }
});