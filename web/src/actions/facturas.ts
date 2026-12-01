"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { esUuid } from "@/lib/formularios";
import { createClient } from "@/lib/supabase/server";

export async function emitirFactura(formData: FormData): Promise<void> {
  const valor = formData.get("presupuesto_id");
  const presupuestoId = typeof valor === "string" ? valor : "";

  if (!esUuid(presupuestoId)) {
    redirect("/panel/presupuestos?aviso=no-existe");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/entrar");
  }

  const { data, error } = await supabase.rpc("emitir_factura", {
    p_presupuesto_id: presupuestoId,
  });

  if (error || !data) {
    console.error("[facturas] Error al emitir factura:", error?.message);
    redirect(
      `/panel/presupuestos/${presupuestoId}?aviso=no-facturada#totales`,
    );
  }

  const factura = data as { id?: string };
  const facturaId = typeof factura.id === "string" ? factura.id : null;

  revalidatePath("/panel");
  revalidatePath("/panel/presupuestos");
  revalidatePath(`/panel/presupuestos/${presupuestoId}`);

  if (facturaId) {
    revalidatePath(`/panel/facturas/${facturaId}`);
    redirect(`/panel/facturas/${facturaId}?emitida=1`);
  }

  redirect(`/panel/presupuestos/${presupuestoId}?aviso=facturada#totales`);
}
