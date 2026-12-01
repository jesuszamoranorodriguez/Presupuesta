import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { responderPresupuesto } from "@/actions/publico";
import { InsigniaEstado } from "@/components/presupuestos/InsigniaEstado";
import { Aviso } from "@/components/ui/Aviso";
import { BotonConfirmar } from "@/components/ui/BotonConfirmar";
import { BotonEnvio } from "@/components/ui/BotonEnvio";
import { EsqueletoPagina } from "@/components/ui/EsqueletoPagina";
import { esUuid } from "@/lib/formularios";
import { formatearFecha } from "@/lib/format/fecha";
import { formatearCantidad, formatearEuros } from "@/lib/format/moneda";
import { ETIQUETAS_TIPO } from "@/lib/presupuestos";
import {
  esPresupuestoPublico,
  type PresupuestoPublico,
} from "@/lib/publico";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Presupuesto — Presupuesta",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ respuesta?: string }>;
};

export default function PresupuestoPublicoPage(props: Props) {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoPresupuestoPublico {...props} />
    </Suspense>
  );
}

async function ContenidoPresupuestoPublico({
  params,
  searchParams,
}: Props) {
  await connection();
  const { token } = await params;

  if (!esUuid(token)) {
    notFound();
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("obtener_presupuesto_publico", {
    p_token: token,
  });

  if (error || !esPresupuestoPublico(data)) {
    notFound();
  }

  const presupuesto: PresupuestoPublico = data;
  const { respuesta } = await searchParams;
  const fechaLimite = presupuesto.fecha_limite
    ? formatearFecha(presupuesto.fecha_limite)
    : null;
  const direccionProfesional = [
    presupuesto.profesional.direccion,
    presupuesto.profesional.cp,
    presupuesto.profesional.ciudad,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="min-h-dvh bg-papel">
      <header className="border-b border-tinta/15">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="text-lg font-extrabold tracking-tight">
            Presupuesta
          </Link>
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-tinta/45">
            Presupuesto
          </span>
        </div>
      </header>

      <main
        id="contenido"
        className="mx-auto max-w-3xl px-5 py-8 sm:px-8 sm:py-12"
      >
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-plano">
          Para {presupuesto.cliente_nombre || "el cliente"}
        </p>
        <h1 className="mt-2 text-balance text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-4xl">
          {presupuesto.titulo}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <InsigniaEstado estado={presupuesto.estado} />
          <span className="text-sm text-tinta/60">
            De {presupuesto.profesional.nombre}
          </span>
        </div>

        <section className="mt-8 border border-tinta/20 bg-white p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-tinta/60">Profesional</h2>
          <p className="mt-3 font-semibold">{presupuesto.profesional.nombre}</p>
          {presupuesto.profesional.nif ? (
            <p className="mt-0.5 text-sm text-tinta/60">
              NIF {presupuesto.profesional.nif}
            </p>
          ) : null}
          {direccionProfesional ? (
            <p className="mt-0.5 text-sm text-tinta/60">
              {direccionProfesional}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {presupuesto.profesional.telefono ? (
              <a
                href={`tel:${presupuesto.profesional.telefono}`}
                className="font-medium text-plano underline-offset-4 hover:underline"
              >
                {presupuesto.profesional.telefono}
              </a>
            ) : null}
            {presupuesto.profesional.email ? (
              <a
                href={`mailto:${presupuesto.profesional.email}`}
                className="break-all font-medium text-plano underline-offset-4 hover:underline"
              >
                {presupuesto.profesional.email}
              </a>
            ) : null}
          </div>
        </section>

        <section className="mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-extrabold tracking-tight">Detalle</h2>
            <p className="text-sm text-tinta/55">
              {presupuesto.partidas.length}{" "}
              {presupuesto.partidas.length === 1 ? "partida" : "partidas"}
            </p>
          </div>

          {presupuesto.partidas.length ? (
            <ol className="mt-3 border-t border-tinta/15">
              {presupuesto.partidas.map((partida) => (
                <li
                  key={`${partida.orden}-${partida.descripcion}`}
                  className="border-b border-tinta/10 py-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-semibold">{partida.descripcion}</p>
                      <p className="mt-1 text-sm text-tinta/60">
                        {ETIQUETAS_TIPO[partida.tipo]},{" "}
                        {formatearCantidad(partida.cantidad)} {partida.unidad} ×{" "}
                        {formatearEuros(partida.precio_unitario)}
                      </p>
                    </div>
                    <p className="shrink-0 text-right font-semibold tabular-nums">
                      {formatearEuros(partida.importe)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 border border-dashed border-tinta/30 px-4 py-6 text-sm text-tinta/60">
              Este presupuesto no tiene partidas.
            </p>
          )}
        </section>

        <section className="mt-8 border border-tinta/20 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-extrabold tracking-tight">Totales</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-tinta/60">Base imponible</dt>
              <dd className="font-medium tabular-nums">
                {formatearEuros(presupuesto.base_imponible)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-tinta/60">
                IVA ({presupuesto.iva_porcentaje} %)
              </dt>
              <dd className="font-medium tabular-nums">
                {formatearEuros(presupuesto.cuota_iva)}
              </dd>
            </div>
          </dl>
          <div className="mt-4 flex items-baseline justify-between gap-4 border-t-2 border-tinta pt-4">
            <p className="font-extrabold">Total</p>
            <p className="text-2xl font-extrabold tabular-nums">
              {formatearEuros(presupuesto.total)}
            </p>
          </div>
        </section>

        {presupuesto.requiere_visita ? (
          <Aviso tono="aviso" className="mt-6">
            El profesional ha indicado que puede ser necesaria una visita
            presencial antes de ejecutar el trabajo.
          </Aviso>
        ) : null}

        {presupuesto.notas ? (
          <section className="mt-8 border border-tinta/20 bg-white p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-tinta/60">Notas</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-tinta/80">
              {presupuesto.notas}
            </p>
          </section>
        ) : null}

        <section
          id="respuesta"
          className="mt-8 border border-tinta/20 bg-white p-5 sm:p-6"
        >
          <h2 className="text-lg font-extrabold tracking-tight">Tu respuesta</h2>

          {respuesta === "error" || respuesta === "no_disponible" ? (
            <Aviso tono="error" className="mt-4">
              No hemos podido registrar tu respuesta. Actualiza la página e
              inténtalo de nuevo.
            </Aviso>
          ) : null}

          {presupuesto.puede_responder ? (
            <>
              <p className="mt-2 text-sm leading-relaxed text-tinta/70">
                Revisa el detalle y los totales. Si todo está correcto, acepta
                el presupuesto. Si no, puedes rechazarlo y el profesional se
                pondrá en contacto contigo.
              </p>

              {fechaLimite ? (
                <p className="mt-2 text-sm text-tinta/60">
                  Puedes responder hasta el <strong>{fechaLimite}</strong>.
                </p>
              ) : null}

              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                <form action={responderPresupuesto}>
                  <input type="hidden" name="token" value={token} />
                  <input type="hidden" name="aceptado" value="1" />
                  <BotonEnvio
                    className="w-full"
                    pendienteTexto="Aceptando…"
                  >
                    Aceptar presupuesto
                  </BotonEnvio>
                </form>

                <form action={responderPresupuesto}>
                  <input type="hidden" name="token" value={token} />
                  <input type="hidden" name="aceptado" value="0" />
                  <BotonConfirmar
                    mensaje="¿Seguro que quieres rechazar este presupuesto?"
                    pendienteTexto="Rechazando…"
                    className="w-full"
                  >
                    Rechazar
                  </BotonConfirmar>
                </form>
              </div>
            </>
          ) : null}

          {presupuesto.estado === "aceptado" ? (
            <Aviso tono="exito" className="mt-4">
              Has aceptado este presupuesto. El profesional se pondrá en
              contacto contigo para coordinar el trabajo.
            </Aviso>
          ) : null}

          {presupuesto.estado === "rechazado" ? (
            <Aviso tono="aviso" className="mt-4">
              Has rechazado este presupuesto. El profesional se pondrá en
              contacto contigo si necesita más información.
            </Aviso>
          ) : null}

          {presupuesto.estado === "caducado" ? (
            <Aviso tono="aviso" className="mt-4">
              Este presupuesto ha caducado y ya no admite respuesta. Pide al
              profesional que te envíe uno actualizado.
            </Aviso>
          ) : null}

          {presupuesto.estado === "facturado" ? (
            <Aviso tono="info" className="mt-4">
              Este presupuesto ya se ha convertido en factura.
            </Aviso>
          ) : null}
        </section>

        <footer className="mt-10 border-t border-tinta/15 pt-5 text-xs leading-relaxed text-tinta/55">
          <p>
            Presupuesto compartido con Presupuesta. Si tienes cualquier duda,
            contacta directamente con {presupuesto.profesional.nombre}.
          </p>
        </footer>
      </main>
    </div>
  );
}
