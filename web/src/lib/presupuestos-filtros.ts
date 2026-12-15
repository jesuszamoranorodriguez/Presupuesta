import { z } from "zod";

import type { Database } from "@/types/database";
import type { EstadoPresupuesto } from "@/lib/presupuestos";
import type { SupabaseClient } from "@supabase/supabase-js";

const ESTADOS_VALIDOS: EstadoPresupuesto[] = [
  "borrador",
  "revisado",
  "enviado",
  "aceptado",
  "rechazado",
  "caducado",
  "facturado",
];

const CAMPOS_ORDENAMIENTO: ("creado_en" | "total")[] = [
  "creado_en",
  "total",
];

const DIRECCIONES: ("asc" | "desc")[] = ["asc", "desc"];

/**
 * Convierte null o cadena vacía en undefined antes de validar los parámetros
 * de búsqueda del listado de presupuestos. Usa z.coerce para los valores
 * que llegan como cadena desde la URL.
 */
const sinValor = (valor: unknown): unknown =>
  valor === null || valor === "" ? undefined : valor;

export const esquemaParametrosPresupuestos = z.object({
  q: z
    .preprocess(sinValor, z.string().trim().max(80).optional())
    .optional(),

  estado: z
    .preprocess(sinValor, z.string().trim().optional())
    .optional()
    .refine(
      (valor) =>
        valor === undefined ||
        ESTADOS_VALIDOS.includes(valor as EstadoPresupuesto),
      "Estado no válido.",
    ),

  sort: z
    .preprocess(sinValor, z.string().trim().optional())
    .optional()
    .refine(
      (valor) =>
        valor === undefined ||
        CAMPOS_ORDENAMIENTO.includes(
          valor as (typeof CAMPOS_ORDENAMIENTO)[number],
        ),
      "Campo de ordenación no válido.",
    ),

  direction: z
    .preprocess(sinValor, z.string().trim().optional())
    .optional()
    .refine(
      (valor) =>
        valor === undefined ||
        DIRECCIONES.includes(valor as (typeof DIRECCIONES)[number]),
      "Dirección de ordenación no válida.",
    ),
});

export type ParametrosPresupuestos = z.infer<
  typeof esquemaParametrosPresupuestos
>;

export type ParametrosPresupuestosInput = {
  q?: string | null;
  estado?: string | null;
  sort?: string | null;
  direction?: string | null;
};

/**
 * Valida los parámetros de URL del listado. Los valores inválidos se ignoran
 * y se usan los defecto (orden por fecha descendente, sin filtro de estado).
 */
export function validarParametrosPresupuestos(
  datos: ParametrosPresupuestosInput,
): ParametrosPresupuestos {
  const resultado = esquemaParametrosPresupuestos.safeParse(datos);

  if (!resultado.success) {
    return {};
  }

  return resultado.data;
}

/**
 * Sanea la búsqueda: recorta a 80 caracteres y reemplaza separadores
 * problemáticos por espacios para evitar inyección en ilike.
 */
export function sanearBusqueda(valor: string | undefined): string | undefined {
  if (!valor) {
    return undefined;
  }

  const limpio = valor.trim().slice(0, 80).replace(/[,()"]/g, " ").trim();

  return limpio.length > 0 ? limpio : undefined;
}

export type ResumenCifras = {
  pendienteRespuesta: number;
  aceptadoSinFacturar: number;
  facturado: number;
};

/**
 * Calcula el resumen de 3 cifras sobre la tabla presupuestos (sin tocar
 * facturas). Respeta el mismo alcance de búsqueda (q y clientesIds) para que
 * el resumen coincida con el listado filtrado. Cada cifra suma el total de los
 * presupuestos de su estado.
 */
export async function resumenCifras(
  supabase: SupabaseClient<Database, "public", "public">,
  alcance: {
    estado?: string | undefined;
    q: string | undefined;
    clientesIds: string[];
  },
): Promise<ResumenCifras> {
  let consulta = supabase.from("presupuestos").select("estado, total");

  // Aplicar el mismo alcance de búsqueda que el listado (sin filtro de estado,
  // porque cada cifra agrupa por su propio estado).
  const filtros: string[] = [];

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

  const totales: Record<string, number> = {
    enviado: 0,
    aceptado: 0,
    facturado: 0,
  };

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
