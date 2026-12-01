"use client";

import { useActionState, useState, type FormEvent } from "react";

import { guardarPropuestaIA, type EstadoGuardarIA } from "@/actions/ia";
import { InsigniaConfianza } from "@/components/presupuestos/InsigniaConfianza";
import { PrecioEstimado } from "@/components/presupuestos/PrecioEstimado";
import { Aviso } from "@/components/ui/Aviso";
import { Boton } from "@/components/ui/Boton";
import { BotonEnvio } from "@/components/ui/BotonEnvio";
import { formatearEuros } from "@/lib/format/moneda";
import type { PropuestaIA } from "@/lib/ia/esquema";
import { ETIQUETAS_TIPO } from "@/lib/presupuestos";

type RespuestaApi = PropuestaIA & {
  proveedor: string;
  modelo: string;
};

type Props = {
  presupuestoId: string;
  descripcionInicial: string;
  tienePartidasIA: boolean;
};

const ESTADO_INICIAL: EstadoGuardarIA = {};

export function GeneradorIA({
  presupuestoId,
  descripcionInicial,
  tienePartidasIA,
}: Props) {
  const [descripcion, setDescripcion] = useState(descripcionInicial);
  const [propuesta, setPropuesta] = useState<RespuestaApi | null>(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [estadoGuardado, accionGuardar] = useActionState(
    guardarPropuestaIA,
    ESTADO_INICIAL,
  );

  async function generar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setCargando(true);
    setError("");
    setPropuesta(null);

    try {
      const respuesta = await fetch("/api/ia/generar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ presupuesto_id: presupuestoId, descripcion }),
      });

      const datos = (await respuesta.json()) as RespuestaApi & {
        error?: string;
      };

      if (!respuesta.ok) {
        throw new Error(
          datos.error ??
            "No hemos podido generar la propuesta. Inténtalo de nuevo.",
        );
      }

      setPropuesta(datos);
    } catch (errorGeneracion) {
      setError(
        errorGeneracion instanceof Error
          ? errorGeneracion.message
          : "No hemos podido generar la propuesta. Inténtalo de nuevo.",
      );
    } finally {
      setCargando(false);
    }
  }

  const bajaConfianza = propuesta?.partidas.some(
    (partida) => partida.confianza === "bajo",
  );

  return (
    <section
      id="generar-ia"
      className="mt-10 border border-tinta/20 bg-white p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-xl font-extrabold tracking-tight">
          Generar partidas con IA
        </h2>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-plano">
          Revisión obligatoria
        </p>
      </div>

      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-tinta/70">
        Describe la avería con tus palabras. La IA propone materiales, horas y
        precios orientativos; <strong>nada se envía al cliente</strong> hasta que
        los revises y confirmes.
      </p>

      <form onSubmit={generar} className="mt-6" aria-busy={cargando}>
        <label
          htmlFor="descripcion-ia"
          className="block text-sm font-semibold text-tinta"
        >
          Descripción de la avería
        </label>
        <textarea
          id="descripcion-ia"
          name="descripcion"
          value={descripcion}
          onChange={(evento) => setDescripcion(evento.target.value)}
          rows={5}
          maxLength={2000}
          autoComplete="off"
          placeholder="Ej.: Fuga en el sifón del lavabo de la cocina. Gotea por la unión del desagüe; hay que sustituir el sifón y revisar la junta."
          aria-describedby="ayuda-descripcion-ia"
          className="mt-2 block w-full resize-y border border-tinta/25 bg-papel px-3 py-3 text-base leading-relaxed text-tinta placeholder:text-tinta/40 focus:border-plano"
        />
        <p
          id="ayuda-descripcion-ia"
          className="mt-1.5 text-xs leading-relaxed text-tinta/60"
        >
          Cuantos más detalles des (medidas, materiales, acceso), más fiables
          serán los precios. Mínimo 20 caracteres.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Boton
            type="submit"
            disabled={cargando || descripcion.trim().length < 20}
          >
            {cargando
              ? "Generando…"
              : tienePartidasIA
                ? "Regenerar propuesta"
                : "Generar partidas"}
          </Boton>
          {tienePartidasIA ? (
            <span className="text-xs leading-relaxed text-tinta/60">
              Se sustituirán las partidas generadas por IA. Las que añadiste a
              mano se conservan.
            </span>
          ) : null}
        </div>
      </form>

      {error ? (
        <Aviso tono="error" className="mt-5">
          {error}
        </Aviso>
      ) : null}

      {estadoGuardado.error ? (
        <Aviso tono="error" className="mt-5">
          {estadoGuardado.error}
        </Aviso>
      ) : null}

      {propuesta ? (
        <div className="mt-7 border-l-4 border-senal bg-senal/5 p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-extrabold">Propuesta para revisar</h3>
            <p className="text-xs text-tinta/60">
              {propuesta.proveedor} · {propuesta.modelo}
            </p>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-tinta/75">
            {propuesta.resumen}
          </p>

          {propuesta.requiere_visita || bajaConfianza ? (
            <Aviso tono="aviso" className="mt-4">
              Hay datos que no se pueden confirmar con el texto. Conviene una
              visita presencial antes de cerrar el precio.
            </Aviso>
          ) : null}

          <ol className="mt-5 border-t border-tinta/15">
            {propuesta.partidas.map((partida, indice) => (
              <li
                key={`${partida.descripcion}-${indice}`}
                className="flex flex-wrap items-start gap-x-4 gap-y-2 border-b border-tinta/10 py-3 last:border-b-0"
              >
                <span className="w-6 shrink-0 pt-0.5 text-sm font-semibold tabular-nums text-tinta/40">
                  {String(indice + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="break-words font-semibold">
                      {partida.descripcion}
                    </p>
                    <PrecioEstimado />
                    <InsigniaConfianza confianza={partida.confianza} />
                  </div>
                  <p className="mt-1 text-sm text-tinta/60">
                    {ETIQUETAS_TIPO[partida.tipo]} · {partida.cantidad}{" "}
                    {partida.unidad} × {formatearEuros(partida.precio_unitario)}
                  </p>
                </div>
                <p className="shrink-0 font-semibold tabular-nums">
                  {formatearEuros(partida.cantidad * partida.precio_unitario)}
                </p>
              </li>
            ))}
          </ol>

          <form action={accionGuardar} className="mt-6">
            <input type="hidden" name="presupuesto_id" value={presupuestoId} />
            <input type="hidden" name="descripcion" value={descripcion} />
            <input
              type="hidden"
              name="propuesta"
              value={JSON.stringify({
                partidas: propuesta.partidas,
                requiere_visita: propuesta.requiere_visita,
                resumen: propuesta.resumen,
                modelo: propuesta.modelo,
              })}
            />
            <div className="flex flex-wrap items-center gap-3">
              <BotonEnvio pendienteTexto="Guardando…">
                Guardar como partidas estimadas
              </BotonEnvio>
              <Boton
                type="button"
                variante="sutil"
                onClick={() => setPropuesta(null)}
                disabled={cargando}
              >
                Descartar
              </Boton>
            </div>
          </form>

          <p className="mt-4 text-xs leading-relaxed text-tinta/60">
            Se guardarán con precio sin confirmar. Podrás editarlas o quitarlas
            antes de validar el presupuesto.
          </p>
        </div>
      ) : null}
    </section>
  );
}
