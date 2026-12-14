"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import type { TablesUpdate } from "@/types/database";

/** Tipos de partida válidos (coinciden con el enum public.tipo_partida). */
const TIPOS_PARTIDA = ["material", "mano_obra", "desplazamiento", "otro"] as const;

/** Unidades válidas (coinciden con el check de la tabla tarifas). */
const UNIDADES_VALIDAS = ["ud", "h", "m", "m²", "servicio"] as const;

type TipoPartida = typeof TIPOS_PARTIDA[number];

/** Esquema para crear tarifa. */
const esquemaCrearTarifa = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio.").max(120, "El nombre es demasiado largo."),
  tipo: z.enum(TIPOS_PARTIDA),
  unidad: z.enum(UNIDADES_VALIDAS),
  precio_sin_iva: z.coerce.number().nonnegative("El precio no puede ser negativo.").max(100000, "El precio es demasiado grande."),
  activa: z.coerce.boolean().default(true),
});

/** Esquema para editar tarifa (todos opcionales salvo id). */
const esquemaEditarTarifa = esquemaCrearTarifa.partial().extend({
  id: z.string().uuid("ID de tarifa no válido."),
});

/**
 * Convierte un valor de FormData (string | null) a undefined si es null o cadena vacía.
 * Esto evita que Zod rechace null en campos optional.
 */
function normalizarFiltro(valor: FormDataEntryValue | null): string | undefined {
  if (valor === null || valor === "") return undefined;
  return String(valor);
}

/**
 * Parsea el checkbox solo_activas de FormData.
 * - "on" o "true" → true
 * - "false" → false
 * - null/undefined/ausente → true (por defecto solo activas)
 */
function parsearSoloActivas(valor: FormDataEntryValue | null): boolean {
  if (valor === null || valor === undefined) return true;
  const str = String(valor).toLowerCase();
  if (str === "false") return false;
  if (str === "true" || str === "on") return true;
  return true;
}

/**
 * Parsea un checkbox booleano para edición (campo opcional).
 * - "on" o "true" → true
 * - "false" → false
 * - null/undefined/ausente → undefined (no actualizar)
 */
function parsearBooleanoOpcional(valor: FormDataEntryValue | null): boolean | undefined {
  if (valor === null || valor === undefined) return undefined;
  const str = String(valor).toLowerCase();
  if (str === "false") return false;
  if (str === "true" || str === "on") return true;
  return undefined;
}

/** Esquema para listar con filtros (valores ya normalizados). */
const esquemaListarTarifas = z.object({
  busqueda: z.string().trim().optional(),
  tipo: z.enum(["material", "mano_obra", "desplazamiento", "otro", "todos"]).optional(),
  solo_activas: z.boolean().default(true),
  pagina: z.coerce.number().int().positive().default(1),
  por_pagina: z.coerce.number().int().positive().max(100).default(20),
});

export type EstadoTarifa = {
  error?: string;
  exito?: string;
};

export type TarifaConDatos = {
  id: string;
  nombre: string;
  tipo: TipoPartida;
  unidad: string;
  precio_sin_iva: number;
  activa: boolean;
  creado_en: string;
  actualizado_en: string;
};

export type ResultadoListarTarifas = {
  tarifas: TarifaConDatos[];
  total: number;
  pagina: number;
  por_pagina: number;
  total_paginas: number;
};

/**
 * Lista las tarifas del profesional con búsqueda y filtros.
 */
export async function listarTarifas(
  _estado: EstadoTarifa,
  formData: FormData,
): Promise<EstadoTarifa & { data?: ResultadoListarTarifas }> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/entrar");
  }

  // Normalizar valores ANTES de validar con Zod
  const busquedaRaw = normalizarFiltro(formData.get("busqueda"));
  const tipoRaw = normalizarFiltro(formData.get("tipo"));
  const soloActivasRaw = parsearSoloActivas(formData.get("solo_activas"));
  const paginaRaw = normalizarFiltro(formData.get("pagina"));
  const porPaginaRaw = normalizarFiltro(formData.get("por_pagina"));

  const parsed = esquemaListarTarifas.safeParse({
    busqueda: busquedaRaw,
    tipo: tipoRaw,
    solo_activas: soloActivasRaw,
    pagina: paginaRaw,
    por_pagina: porPaginaRaw,
  });

  if (!parsed.success) {
    console.error("Error validando filtros de tarifas:", parsed.error.flatten());
    return { error: "Parámetros de búsqueda no válidos." };
  }

  const { busqueda, tipo, solo_activas, pagina, por_pagina } = parsed.data;
  const desde = (pagina - 1) * por_pagina;
  const hasta = desde + por_pagina - 1;

  let query = supabase
    .from("tarifas")
    .select("id, nombre, tipo, unidad, precio_sin_iva, activa, creado_en, actualizado_en", { count: "exact" })
    .eq("propietario_id", user.id)
    .order("nombre", { ascending: true })
    .range(desde, hasta);

  if (solo_activas) {
    query = query.eq("activa", true);
  }

  if (tipo && tipo !== "todos") {
    query = query.eq("tipo", tipo);
  }

  if (busqueda) {
    query = query.ilike("nombre", `%${busqueda}%`);
  }

  const { data, error, count } = await query;

  if (error) {
    console.error("Error listando tarifas:", error);
    return { error: "No hemos podido obtener las tarifas." };
  }

  const total = count ?? 0;
  const total_paginas = Math.ceil(total / por_pagina);

    const tarifas = (data ?? []).map((t) => ({
    id: t.id,
    nombre: t.nombre,
    tipo: t.tipo as TipoPartida,
    unidad: t.unidad,
    precio_sin_iva: Number(t.precio_sin_iva),
    activa: t.activa,
    creado_en: t.creado_en,
    actualizado_en: t.actualizado_en,
  }));

  return {
    data: {
      tarifas,
      total,
      pagina,
      por_pagina,
      total_paginas,
    },
  };
}

/**
 * Crea una nueva tarifa.
 */
export async function crearTarifa(
  _estado: EstadoTarifa,
  formData: FormData,
): Promise<EstadoTarifa> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/entrar");
  }

  const parsed = esquemaCrearTarifa.safeParse({
    nombre: formData.get("nombre"),
    tipo: formData.get("tipo"),
    unidad: formData.get("unidad"),
    precio_sin_iva: formData.get("precio_sin_iva"),
    activa: formData.get("activa"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }

  const { error } = await supabase
    .from("tarifas")
    .insert({
      propietario_id: user.id,
      nombre: parsed.data.nombre,
      tipo: parsed.data.tipo,
      unidad: parsed.data.unidad,
      precio_sin_iva: parsed.data.precio_sin_iva,
      activa: parsed.data.activa,
    });

  if (error) {
    console.error("Error creando tarifa:", error);
    return { error: "No hemos podido crear la tarifa." };
  }

  revalidatePath("/panel/tarifas");
  return { exito: "Tarifa creada correctamente." };
}

/**
 * Edita una tarifa existente.
 */
export async function editarTarifa(
  _estado: EstadoTarifa,
  formData: FormData,
): Promise<EstadoTarifa> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/entrar");
  }

  // Normalizar activa ANTES de validar (para que null no se convierta en false)
  const activaEdit = parsearBooleanoOpcional(formData.get("activa"));

  const parsed = esquemaEditarTarifa.safeParse({
    id: formData.get("id"),
    nombre: formData.get("nombre"),
    tipo: formData.get("tipo"),
    unidad: formData.get("unidad"),
    precio_sin_iva: formData.get("precio_sin_iva"),
    activa: activaEdit,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }

  const { id, ...datos } = parsed.data;

  // Solo actualizar los campos proporcionados
  const actualizar: TablesUpdate<"tarifas"> = {};
  if (datos.nombre !== undefined) actualizar.nombre = datos.nombre;
  if (datos.tipo !== undefined) actualizar.tipo = datos.tipo;
  if (datos.unidad !== undefined) actualizar.unidad = datos.unidad;
  if (datos.precio_sin_iva !== undefined) actualizar.precio_sin_iva = datos.precio_sin_iva;
  if (datos.activa !== undefined) actualizar.activa = datos.activa;

  if (Object.keys(actualizar).length === 0) {
    return { error: "No hay cambios para guardar." };
  }

  const { error } = await supabase
    .from("tarifas")
    .update(actualizar)
    .eq("id", id)
    .eq("propietario_id", user.id);

  if (error) {
    console.error("Error editando tarifa:", error);
    return { error: "No hemos podido editar la tarifa." };
  }

  revalidatePath("/panel/tarifas");
  return { exito: "Tarifa actualizada correctamente." };
}

/**
 * Activa o desactiva una tarifa (toggle).
 */
export async function toggleActivaTarifa(
  _estado: EstadoTarifa,
  formData: FormData,
): Promise<EstadoTarifa> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/entrar");
  }

  const id = formData.get("id");
  const activa = formData.get("activa") === "true";

  if (!id || typeof id !== "string") {
    return { error: "ID de tarifa no válido." };
  }

  const { error } = await supabase
    .from("tarifas")
    .update({ activa })
    .eq("id", id)
    .eq("propietario_id", user.id);

  if (error) {
    console.error("Error cambiando estado tarifa:", error);
    return { error: "No hemos podido cambiar el estado de la tarifa." };
  }

  revalidatePath("/panel/tarifas");
  return { exito: activa ? "Tarifa activada." : "Tarifa desactivada." };
}

/**
 * Obtiene una tarifa por ID (para editar).
 */
export async function obtenerTarifa(
  _estado: EstadoTarifa,
  formData: FormData,
): Promise<EstadoTarifa & { data?: TarifaConDatos }> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/entrar");
  }

  const id = formData.get("id");

  if (!id || typeof id !== "string") {
    return { error: "ID de tarifa no válido." };
  }

  const { data, error } = await supabase
    .from("tarifas")
    .select("id, nombre, tipo, unidad, precio_sin_iva, activa, creado_en, actualizado_en")
    .eq("id", id)
    .eq("propietario_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Error obteniendo tarifa:", error);
    return { error: "No hemos podido obtener la tarifa." };
  }

  if (!data) {
    return { error: "Tarifa no encontrada." };
  }

  return {
    data: {
      id: data.id,
      nombre: data.nombre,
      tipo: data.tipo as TipoPartida,
      unidad: data.unidad,
      precio_sin_iva: Number(data.precio_sin_iva),
      activa: data.activa,
      creado_en: data.creado_en,
      actualizado_en: data.actualizado_en,
    },
  };
}