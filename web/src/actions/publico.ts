"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { esUuid, texto } from "@/lib/formularios";
import { createClient } from "@/lib/supabase/server";

type RespuestaRpc = {
  ok?: boolean;
  motivo?: string;
  estado?: string;
};

/**
 * Acción pública: no pide sesión. El token del enlace es la única credencial y
 * la RPC comprueba en la base de datos que el presupuesto sigue vigente.
 */
export async function responderPresupuesto(formData: FormData): Promise<void> {
  const token = texto(formData, "token");
  const aceptado = texto(formData, "aceptado") === "1";

  if (!esUuid(token)) {
    redirect("/");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("responder_presupuesto", {
    p_token: token,
    p_aceptado: aceptado,
  });

  const respuesta = (data ?? null) as RespuestaRpc | null;

  if (error || !respuesta?.ok) {
    const motivo = respuesta?.motivo ?? "error";

    redirect(`/p/${token}?respuesta=${motivo}`);
  }

  revalidatePath(`/p/${token}`);

  redirect(`/p/${token}?respuesta=${aceptado ? "aceptado" : "rechazado"}`);
}
