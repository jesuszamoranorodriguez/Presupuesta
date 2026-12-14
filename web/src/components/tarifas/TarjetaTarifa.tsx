"use client";

import { useActionState } from "react";
import { EnlaceBoton } from "@/components/ui/Boton";
import { formatearEuros } from "@/lib/format/moneda";
import { ETIQUETAS_TIPO } from "@/lib/presupuestos";
import type { TarifaConDatos } from "@/actions/tarifas";

type EstadoToggle = { error?: string; exito?: string };
const ESTADO_INICIAL: EstadoToggle = {};

type Props = {
  tarifa: TarifaConDatos;
  onToggle: (activa: boolean) => Promise<EstadoToggle>;
  editarUrl: string;
};

export function TarjetaTarifa({ tarifa, onToggle, editarUrl }: Props) {
  const [estado, accion, pendiente] = useActionState<EstadoToggle, FormData>(
    async (_estado: EstadoToggle, formData: FormData) => {
      const id = formData.get("id");
      const activa = formData.get("activa") === "true";

      if (!id || typeof id !== "string") {
        return { error: "ID de tarifa no válido." };
      }

      return onToggle(activa);
    },
    ESTADO_INICIAL,
  );

  return (
    <article
      className={`border border-tinta/20 bg-white p-5 transition-colors ${
        tarifa.activa ? "" : "opacity-60 bg-tinta/5"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="font-extrabold truncate">{tarifa.nombre}</h3>
            {!tarifa.activa && (
              <span
                className="inline-flex items-center border border-tinta/30 bg-white px-1.5 py-0.5 text-xs font-semibold text-tinta/60 shrink-0"
              >
                Inactiva
              </span>
            )}
          </div>

          <p className="mt-1 text-sm text-tinta/60">
            {ETIQUETAS_TIPO[tarifa.tipo]} · {tarifa.unidad} ·{" "}
            {formatearEuros(tarifa.precio_sin_iva)}/u. sin IVA
          </p>
        </div>

        <form action={accion}>
          <input type="hidden" name="id" value={tarifa.id} />
          <input type="hidden" name="activa" value={String(!tarifa.activa)} />
          <button
            type="submit"
            disabled={pendiente}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium transition-colors shrink-0 ${
              tarifa.activa
                ? "border border-tinta/30 bg-white text-tinta hover:bg-tinta/5"
                : "border border-confirmado/40 bg-confirmado/10 text-confirmado hover:bg-confirmado/20"
            } ${pendiente ? "opacity-60 cursor-not-allowed" : ""}`}
            aria-pressed={tarifa.activa}
            aria-label={tarifa.activa ? "Desactivar tarifa" : "Activar tarifa"}
          >
            {tarifa.activa ? "Activa" : "Inactiva"}
          </button>
        </form>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <EnlaceBoton href={editarUrl} variante="sutil" className="text-sm">
          Editar
        </EnlaceBoton>
      </div>

      {estado.error && (
        <div className="mt-3 text-sm font-medium text-senal" role="alert">
          {estado.error}
        </div>
      )}
    </article>
  );
}