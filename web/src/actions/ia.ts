"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { esUuid, texto } from "@/lib/formularios";
import {
  esquemaDescripcionIA,
  esquemaPropuestaGuardada,
  esquemaPartidaPropuesta,
} from "@/lib/ia";
import { esEditable } from "@/lib/presupuestos";
import { createClient } from "@/lib/supabase/server";
import { generarPropuestaIA, type ResultadoGeneracion } from "@/lib/ia";
import { mensajeUsuario, TarifaParaPrompt } from "@/lib/ia/prompt";

export type EstadoGuardarIA = {
  error?: string;
};

function revalidar(presupuestoId: string) {
  revalidatePath("/panel");
  revalidatePath("/panel/presupuestos");
  revalidatePath(`/panel/presupuestos/${presupuestoId}`);
}

/**
 * Obtiene las tarifas activas del profesional (máx. 100) para incluirlas en el prompt.
 */
async function obtenerTarifasParaPrompt(supabase: Awaited<ReturnType<typeof createClient>>, userId: string): Promise<TarifaParaPrompt[]> {
  const { data, error } = await supabase
    .from("tarifas")
    .select("id, nombre, tipo, unidad, precio_sin_iva")
    .eq("propietario_id", userId)
    .eq("activa", true)
    .limit(100)
    .order("nombre", { ascending: true });

  if (error) {
    console.error("Error obteniendo tarifas para prompt:", error);
    return [];
  }

  return (data ?? []).map((t) => ({
    id: t.id,
    nombre: t.nombre,
    tipo: t.tipo,
    unidad: t.unidad,
    precio_sin_iva: Number(t.precio_sin_iva),
  }));
}

/**
 * Resuelve tarifa_id a precio_unitario si la tarifa es válida, activa y del profesional.
 * Devuelve los datos resueltos para la partida.
 */
async function resolverTarifaPartida(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  partida: z.infer<typeof esquemaPartidaPropuesta>
): Promise<{
  precio_unitario: number;
  origen: "ia" | "catalogo";
  confianza: "alto" | "medio" | "bajo";
  tarifa_id: string | null;
}> {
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
 * Genera la propuesta de IA para una descripción dada.
 * Incluye las tarifas activas del profesional en el prompt.
 */
export async function generarPropuestaConTarifas(
  _estado: EstadoGuardarIA,
  formData: FormData,
): Promise<{ error?: string; propuesta?: z.infer<typeof esquemaPropuestaGuardada> }> {
  const presupuestoId = texto(formData, "presupuesto_id");
  const descripcionTexto = texto(formData, "descripcion");

  if (!esUuid(presupuestoId)) {
    return { error: "Ese presupuesto ya no existe." };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/entrar");
  }

  const { data: presupuesto } = await supabase
    .from("presupuestos")
    .select("estado")
    .eq("id", presupuestoId)
    .maybeSingle();

  if (!presupuesto) {
    return { error: "Ese presupuesto ya no existe." };
  }

  if (!esEditable(presupuesto.estado)) {
    return { error: "Este presupuesto ya no se puede modificar." };
  }

  const descripcion = esquemaDescripcionIA.safeParse(descripcionTexto);

  if (!descripcion.success) {
    return {
      error:
        descripcion.error.issues[0]?.message ??
        "Describe la avería antes de generar.",
    };
  }

  // Obtener tarifas activas para el prompt
  const tarifas = await obtenerTarifasParaPrompt(supabase, user.id);

  // Generar prompt con tarifas
  const prompt = mensajeUsuario(descripcion.data, tarifas);

  // Llamar a la IA
  let resultado: ResultadoGeneracion;
  try {
    resultado = await generarPropuestaIA(prompt);
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : "Error generando la propuesta con IA.";
    return { error: mensaje };
  }

  // Validar la respuesta (ya viene validada por el proveedor, pero doble check)
  const propuesta = esquemaPropuestaGuardada.safeParse({
    ...resultado.propuesta,
    modelo: resultado.modelo,
  });

  if (!propuesta.success) {
    return { error: "La propuesta generada no es válida. Inténtalo de nuevo." };
  }

  return { propuesta: propuesta.data };
}

/**
 * Guarda la propuesta que ya ha revisado el profesional. Todo se valida otra
 * vez en servidor: el JSON viene del navegador y no es de confianza.
 * Resuelve tarifa_id a precio real si la tarifa es válida y del profesional.
 */
export async function guardarPropuestaIA(
  _estado: EstadoGuardarIA,
  formData: FormData,
): Promise<EstadoGuardarIA> {
  const presupuestoId = texto(formData, "presupuesto_id");

  if (!esUuid(presupuestoId)) {
    return { error: "Ese presupuesto ya no existe." };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/entrar");
  }

  const { data: presupuesto } = await supabase
    .from("presupuestos")
    .select("estado")
    .eq("id", presupuestoId)
    .maybeSingle();

  if (!presupuesto) {
    return { error: "Ese presupuesto ya no existe." };
  }

  if (!esEditable(presupuesto.estado)) {
    return { error: "Este presupuesto ya no se puede modificar." };
  }

  const descripcion = esquemaDescripcionIA.safeParse(
    texto(formData, "descripcion"),
  );

  if (!descripcion.success) {
    return {
      error:
        descripcion.error.issues[0]?.message ??
        "Describe la avería antes de guardar.",
    };
  }

  let datosPropuesta: unknown;

  try {
    datosPropuesta = JSON.parse(texto(formData, "propuesta"));
  } catch {
    return { error: "La propuesta recibida no era válida. Vuelve a generarla." };
  }

  const propuesta = esquemaPropuestaGuardada.safeParse(datosPropuesta);

  if (!propuesta.success) {
    return { error: "La propuesta recibida no es válida. Vuelve a generarla." };
  }

  // Regenerar sustituye las líneas de IA y las del catálogo: las añadidas a mano se quedan.
  const { error: errorBorrado } = await supabase
    .from("partidas")
    .delete()
    .eq("presupuesto_id", presupuestoId)
    .in("origen", ["ia", "catalogo"]);

  if (errorBorrado) {
    return {
      error: "No hemos podido sustituir las partidas generadas antes.",
    };
  }

  const { data: ultima } = await supabase
    .from("partidas")
    .select("orden")
    .eq("presupuesto_id", presupuestoId)
    .order("orden", { ascending: false })
    .limit(1)
    .maybeSingle();

  const ordenBase = ultima?.orden ?? 0;

  // Resolver cada tarifa_id y preparar filas
  const filas = [];
  for (let indice = 0; indice < propuesta.data.partidas.length; indice++) {
    const partida = propuesta.data.partidas[indice];
    const resuelta = await resolverTarifaPartida(supabase, user.id, partida);

    filas.push({
      presupuesto_id: presupuestoId,
      tipo: partida.tipo,
      descripcion: partida.descripcion,
      cantidad: partida.cantidad,
      unidad: partida.unidad,
      precio_unitario: resuelta.precio_unitario,
      origen: resuelta.origen,
      confianza: resuelta.confianza,
      tarifa_id: resuelta.tarifa_id,
      precio_confirmado: false,
      orden: ordenBase + indice + 1,
    });
  }

  const { error: errorInsercion } = await supabase
    .from("partidas")
    .insert(filas);

  if (errorInsercion) {
    return {
      error: "No hemos podido guardar las partidas generadas. Inténtalo de nuevo.",
    };
  }

  const { data: actualizado, error: errorPresupuesto } = await supabase
    .from("presupuestos")
    .update({
      descripcion_averia: descripcion.data,
      ia_modelo: propuesta.data.modelo,
      ia_generado_en: new Date().toISOString(),
      estado: "borrador",
      validado_en: null,
    })
    .eq("id", presupuestoId)
    .in("estado", ["borrador", "revisado"])
    .select("id")
    .maybeSingle();

  if (errorPresupuesto || !actualizado) {
    return {
      error: "No hemos podido terminar de guardar la propuesta. Inténtalo de nuevo.",
    };
  }

  revalidar(presupuestoId);

  redirect(`/panel/presupuestos/${presupuestoId}?ia=guardadas#partidas`);
}
