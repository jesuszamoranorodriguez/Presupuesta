"use client";

import { useActionState, useEffect, useState } from "react";
import { crearTarifa, editarTarifa, obtenerTarifa } from "@/actions/tarifas";
import type { EstadoTarifa } from "@/actions/tarifas";
import { Aviso } from "@/components/ui/Aviso";
import { Boton, EnlaceBoton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { CampoSelect } from "@/components/ui/CampoSelect";
import { EnfocarErrores } from "@/components/ui/EnfocarErrores";
import { TIPOS_PARTIDA, ETIQUETAS_TIPO } from "@/lib/presupuestos";

const ESTADO_INICIAL: EstadoTarifa = {};

const UNIDADES_VALIDAS = ["ud", "h", "m", "m²", "servicio"] as const;

type Props = {
  tarifaId?: string;
  cancelarUrl: string;
};

export function FormularioTarifa({ tarifaId, cancelarUrl }: Props) {
  const [estado, accion, pendiente] = useActionState(
    tarifaId ? editarTarifa : crearTarifa,
    ESTADO_INICIAL,
  );

  const [cargando, setCargando] = useState(true);
  const [valoresIniciales, setValoresIniciales] = useState({
    nombre: "",
    tipo: "material" as (typeof TIPOS_PARTIDA)[number],
    unidad: "ud" as (typeof UNIDADES_VALIDAS)[number],
    precio_sin_iva: "",
    activa: true,
  });

  // Cargar datos si es edición
  useEffect(() => {
    let ignorar = false;

    async function cargarTarifa() {
      if (!tarifaId) {
        setCargando(false);
        return;
      }

      setCargando(true);
      const resultado = await obtenerTarifa(ESTADO_INICIAL, appendFormData({ id: tarifaId }));

      if (!ignorar && resultado.data) {
        const tarifa = resultado.data;
        setValoresIniciales({
          nombre: tarifa.nombre,
          tipo: tarifa.tipo,
          unidad: tarifa.unidad as (typeof UNIDADES_VALIDAS)[number],
          precio_sin_iva: String(tarifa.precio_sin_iva),
          activa: tarifa.activa,
        });
      }

      if (!ignorar) {
        setCargando(false);
      }
    }

    cargarTarifa();

    return () => {
      ignorar = true;
    };
  }, [tarifaId]);

  if (cargando) {
    return (
      <div className="flex items-center justify-center py-10">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-tinta border-t-transparent" />
      </div>
    );
  }

  return (
    <form action={accion} noValidate>
      {tarifaId && <input type="hidden" name="id" value={tarifaId} />}

      <EnfocarErrores errores={estado.error ? { form: estado.error } : {}} />
      {estado.error && (
        <Aviso tono="error" className="mb-5">
          {estado.error}
        </Aviso>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          id="tarifa-nombre"
          name="nombre"
          etiqueta="Nombre"
          ayuda="Ej. Pintura interior, Mano de obra electricista, Cable 2.5mm²…"
          defaultValue={valoresIniciales.nombre}
          maxLength={120}
          required
        />

        <CampoSelect
          id="tarifa-tipo"
          name="tipo"
          etiqueta="Tipo"
          defaultValue={valoresIniciales.tipo}
          required
        >
          {TIPOS_PARTIDA.map((tipo) => (
            <option key={tipo} value={tipo}>
              {ETIQUETAS_TIPO[tipo]}
            </option>
          ))}
        </CampoSelect>

        <CampoSelect
          id="tarifa-unidad"
          name="unidad"
          etiqueta="Unidad"
          defaultValue={valoresIniciales.unidad}
          required
        >
          {UNIDADES_VALIDAS.map((unidad) => (
            <option key={unidad} value={unidad}>
              {unidad}
            </option>
          ))}
        </CampoSelect>

        <Campo
          id="tarifa-precio"
          name="precio_sin_iva"
          type="number"
          etiqueta="Precio sin IVA (€)"
          ayuda="Precio unitario sin IVA. Ej. 15.50"
          defaultValue={valoresIniciales.precio_sin_iva}
          inputMode="decimal"
          step="0.01"
          min="0"
          max="100000"
          required
        />

        <div className="sm:col-span-2">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              name="activa"
              defaultChecked={valoresIniciales.activa}
              className="h-4 w-4 border-tinta/25 rounded focus:ring-plano"
            />
            <span className="text-sm font-medium text-tinta">Activa</span>
          </label>
          <p className="mt-1 text-xs text-tinta/60">
            Las tarifas inactivas no se muestran a la IA ni en el listado
            (si filtras por activas).
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4 border-t border-tinta/10 pt-5 sm:flex-row sm:items-center sm:justify-end">
        <EnlaceBoton href={cancelarUrl} variante="sutil">
          Cancelar
        </EnlaceBoton>
        <Boton type="submit" disabled={pendiente} variante="primario">
          {pendiente ? "Guardando…" : tarifaId ? "Guardar cambios" : "Crear tarifa"}
        </Boton>
      </div>
    </form>
  );
}

function appendFormData(data: Record<string, string>) {
  const formData = new FormData();
  Object.entries(data).forEach(([key, value]) => formData.append(key, value));
  return formData;
}