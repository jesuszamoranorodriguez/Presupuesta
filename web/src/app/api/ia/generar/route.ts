import { NextResponse } from "next/server";
import { z } from "zod";

import { obtenerSesion } from "@/lib/auth";
import {
  ErrorIA,
  esquemaDescripcionIA,
  generarPropuestaIA,
} from "@/lib/ia";
import { esEditable } from "@/lib/presupuestos";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

const esquemaCuerpo = z
  .object({
    presupuesto_id: z.uuid("El identificador del presupuesto no es válido."),
    descripcion: esquemaDescripcionIA,
  })
  .strict();

export async function POST(request: Request) {
  const sesion = await obtenerSesion();

  if (!sesion) {
    return NextResponse.json(
      { error: "Inicia sesión para usar la IA." },
      { status: 401 },
    );
  }

  let datosCuerpo: unknown;

  try {
    datosCuerpo = await request.json();
  } catch {
    return NextResponse.json(
      { error: "La petición no era un JSON válido." },
      { status: 400 },
    );
  }

  const resultado = esquemaCuerpo.safeParse(datosCuerpo);

  if (!resultado.success) {
    const primerProblema = resultado.error.issues[0];

    return NextResponse.json(
      { error: primerProblema?.message ?? "Revisa los datos enviados." },
      { status: 400 },
    );
  }

  const { presupuesto_id, descripcion } = resultado.data;
  const supabase = await createClient();

  const { data: presupuesto } = await supabase
    .from("presupuestos")
    .select("estado")
    .eq("id", presupuesto_id)
    .maybeSingle();

  if (!presupuesto) {
    return NextResponse.json(
      { error: "Ese presupuesto ya no existe." },
      { status: 404 },
    );
  }

  if (!esEditable(presupuesto.estado)) {
    return NextResponse.json(
      {
        error:
          "Este presupuesto ya está aceptado o facturado: no admite cambios.",
      },
      { status: 409 },
    );
  }

  try {
    const generado = await generarPropuestaIA(descripcion);

    return NextResponse.json({
      ...generado.propuesta,
      proveedor: generado.proveedor,
      modelo: generado.modelo,
    });
  } catch (error) {
    if (error instanceof ErrorIA) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }

    console.error("Error inesperado al generar la propuesta de IA", error);

    return NextResponse.json(
      {
        error:
          "No hemos podido generar la propuesta. Inténtalo de nuevo en unos segundos.",
      },
      { status: 500 },
    );
  }
}
