import { z } from "zod";

import { TIPOS_PARTIDA } from "@/lib/presupuestos";

/**
 * Contrato de datos entre la capa de IA y el resto de la aplicación.
 * Es independiente del proveedor: Groq hoy, Gemini u otro mañana.
 */

export const esquemaConfianza = z.enum(["alto", "medio", "bajo"]);

export const esquemaPartidaPropuesta = z
  .object({
    tipo: z.enum(TIPOS_PARTIDA),
    descripcion: z
      .string()
      .trim()
      .min(3, "La descripción de la partida es demasiado corta.")
      .max(160, "La descripción de la partida es demasiado larga."),
    cantidad: z
      .number()
      .positive("La cantidad debe ser mayor que cero.")
      .max(1000, "La cantidad es demasiado grande."),
    unidad: z
      .string()
      .trim()
      .min(1, "Falta la unidad.")
      .max(20, "La unidad es demasiado larga."),
    precio_unitario: z
      .number()
      .nonnegative("El precio no puede ser negativo.")
      .max(100000, "El precio es demasiado grande."),
    confianza: esquemaConfianza,
    tarifa_id: z.string().uuid("El ID de tarifa no es válido.").optional(),
  })
  .strict();

export const esquemaPropuestaIA = z
  .object({
    partidas: z
      .array(esquemaPartidaPropuesta)
      .min(1, "La propuesta debe incluir al menos una partida.")
      .max(20, "La propuesta tiene demasiadas partidas."),
    requiere_visita: z.boolean(),
    resumen: z
      .string()
      .trim()
      .min(10, "Falta el resumen.")
      .max(300, "El resumen es demasiado largo."),
  })
  .strict();

/** Descripción que acepta la API antes de llamar al proveedor. */
export const esquemaDescripcionIA = z
  .string()
  .trim()
  .min(20, "Describe la avería con al menos 20 caracteres.")
  .max(2000, "La descripción es demasiado larga.");

/** Lo que el navegador devuelve al servidor para guardar la propuesta. */
export const esquemaPropuestaGuardada = esquemaPropuestaIA.extend({
  modelo: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[\w./:-]+$/, "El modelo de IA no es válido."),
});

export type NivelConfianzaIA = z.infer<typeof esquemaConfianza>;
export type PartidaPropuesta = z.infer<typeof esquemaPartidaPropuesta>;
export type PropuestaIA = z.infer<typeof esquemaPropuestaIA>;
export type PropuestaGuardada = z.infer<typeof esquemaPropuestaGuardada>;

/**
 * JSON Schema que se envía al proveedor para forzar salida estructurada.
 * Se deriva del mismo zod que valida la respuesta, así no puede divergir.
 * `strict: true` de Groq exige `additionalProperties: false` y todos los
 * campos obligatorios; zod ya lo genera con `.strict()`.
 */
const esquemaGenerado = z.toJSONSchema(esquemaPropuestaIA, {
  io: "input",
}) as Record<string, unknown>;

delete esquemaGenerado.$schema;

export const esquemaJsonIA = esquemaGenerado;
