import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";

/**
 * Test del JSON Schema que se envía a Groq (structured outputs, modo estricto).
 * Regenera el esquema de una partida igual que en web/src/lib/ia/esquema.ts
 * y comprueba que TODAS sus propiedades aparecen en `required`, incluida
 * `tarifa_id` (que ahora es `z.string().uuid().nullable()`, es decir, obligatoria
 * pero acepta `null` cuando la partida no viene del catálogo).
 */

const esquemaConfianza = z.enum(["alto", "medio", "bajo"]);

const esquemaPartidaPropuesta = z
  .object({
    tipo: z.enum(["material", "mano_obra", "desplazamiento", "otro"]),
    descripcion: z.string().trim().min(3).max(160),
    cantidad: z.number().positive().max(1000),
    unidad: z.string().trim().min(1).max(20),
    precio_unitario: z.number().nonnegative().max(100000),
    confianza: esquemaConfianza,
    tarifa_id: z.string().uuid().nullable(),
  })
  .strict();

const jsonSchema = z.toJSONSchema(esquemaPartidaPropuesta, {
  io: "input",
});

const PROPIEDADES_ESPERADAS = [
  "tarifa_id",
  "tipo",
  "descripcion",
  "cantidad",
  "unidad",
  "precio_unitario",
  "confianza",
];

test("esquema JSON de partida: todas las propiedades están en required (incluye tarifa_id)", () => {
  const required = jsonSchema.required ?? [];

  for (const prop of PROPIEDADES_ESPERADAS) {
    assert.ok(
      required.includes(prop),
      `La propiedad "${prop}" debería estar en required del JSON Schema`,
    );
  }

  assert.equal(
    required.length,
    PROPIEDADES_ESPERADAS.length,
    "required no debe incluir propiedades extra ni faltar ninguna",
  );
});
