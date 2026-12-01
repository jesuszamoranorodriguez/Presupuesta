"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { esUuid, texto } from "@/lib/formularios";
import {
  esquemaDescripcionIA,
  esquemaPropuestaGuardada,
} from "@/lib/ia";
import { esEditable } from "@/lib/presupuestos";
import { createClient } from "@/lib/supabase/server";

export type EstadoGuardarIA = {
  error?: string;
};

function revalidar(presupuestoId: string) {
  revalidatePath("/panel");
  revalidatePath("/panel/presupuestos");
  revalidatePath(`/panel/presupuestos/${presupuestoId}`);
}

/**
 * Guarda la propuesta que ya ha revisado el profesional. Todo se valida otra
 * vez en servidor: el JSON viene del navegador y no es de confianza.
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

  // Regenerar sustituye solo las líneas de IA: las añadidas a mano se quedan.
  const { error: errorBorrado } = await supabase
    .from("partidas")
    .delete()
    .eq("presupuesto_id", presupuestoId)
    .eq("origen", "ia");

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

  const filas = propuesta.data.partidas.map((partida, indice) => ({
    presupuesto_id: presupuestoId,
    tipo: partida.tipo,
    descripcion: partida.descripcion,
    cantidad: partida.cantidad,
    unidad: partida.unidad,
    precio_unitario: partida.precio_unitario,
    origen: "ia" as const,
    confianza: partida.confianza,
    precio_confirmado: false,
    orden: ordenBase + indice + 1,
  }));

  const { error: errorInsercion } = await supabase.from("partidas").insert(filas);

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
