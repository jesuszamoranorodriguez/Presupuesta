import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { BotonImprimir } from "@/components/facturas/BotonImprimir";
import { QrFactura } from "@/components/facturas/QrFactura";
import { Aviso } from "@/components/ui/Aviso";
import { EsqueletoPagina } from "@/components/ui/EsqueletoPagina";
import { perfilCompleto, requerirSesion } from "@/lib/auth";
import { formatearFecha } from "@/lib/format/fecha";
import { formatearCantidad, formatearEuros } from "@/lib/format/moneda";
import { ETIQUETAS_TIPO } from "@/lib/presupuestos";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Factura — Presupuesta",
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ emitida?: string }>;
};

export default function Factura({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoFactura params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ContenidoFactura({ params, searchParams }: Props) {
  const { id } = await params;
  const { emitida } = await searchParams;
  const { perfil } = await requerirSesion();

  if (!perfil || !perfilCompleto(perfil)) {
    redirect("/onboarding");
  }

  const supabase = await createClient();
  const { data: factura } = await supabase
    .from("facturas")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!factura) {
    notFound();
  }

  const { data: lineas } = await supabase
    .from("factura_lineas")
    .select("*")
    .eq("factura_id", id)
    .order("orden", { ascending: true })
    .order("creado_en", { ascending: true });

  const direccionEmisor = [
    factura.emisor_direccion,
    factura.emisor_cp,
    factura.emisor_ciudad,
    factura.emisor_provincia,
  ]
    .filter(Boolean)
    .join(", ");

  const direccionCliente = [
    factura.cliente_direccion,
    factura.cliente_cp,
    factura.cliente_ciudad,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <main
      id="contenido"
      className="mx-auto max-w-4xl px-5 py-10 sm:px-8 lg:py-14 print:max-w-none print:px-0 print:py-0"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/panel/presupuestos/${factura.presupuesto_id}`}
          className="text-sm font-medium text-plano underline-offset-4 hover:underline"
        >
          ← Volver al presupuesto
        </Link>
        <BotonImprimir />
      </div>

      {emitida === "1" ? (
        <Aviso tono="exito" className="mb-6 print:hidden">
          Factura emitida correctamente. Puedes imprimirla o guardarla como PDF.
        </Aviso>
      ) : null}

      <article className="border border-tinta/20 bg-white p-6 shadow-[5px_5px_0_0_var(--color-linea)] print:border-0 print:p-0 print:shadow-none sm:p-8">
        <header className="flex flex-col gap-6 border-b border-tinta/15 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-tinta/50">
              Factura
            </p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
              {factura.numero_completo}
            </h1>
            <p className="mt-2 text-sm text-tinta/65">
              Fecha de emisión: {formatearFecha(factura.fecha_emision)}
            </p>
            <p className="mt-1 text-sm text-tinta/65">
              Estado: <span className="font-medium text-tinta">Emitida</span>
            </p>
          </div>
          <div className="text-sm sm:text-right">
            <p className="font-extrabold">{factura.emisor_nombre}</p>
            <p className="text-tinta/70">NIF {factura.emisor_nif}</p>
            {direccionEmisor ? (
              <p className="mt-1 text-tinta/65">{direccionEmisor}</p>
            ) : null}
            {factura.emisor_telefono ? (
              <p className="text-tinta/65">{factura.emisor_telefono}</p>
            ) : null}
            {factura.emisor_email ? (
              <p className="text-tinta/65">{factura.emisor_email}</p>
            ) : null}
          </div>
        </header>

        <section className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-tinta/50">
              Cliente
            </h2>
            <p className="mt-2 font-semibold">{factura.cliente_nombre}</p>
            {factura.cliente_nif ? (
              <p className="text-sm text-tinta/70">NIF {factura.cliente_nif}</p>
            ) : null}
            {direccionCliente ? (
              <p className="text-sm text-tinta/65">{direccionCliente}</p>
            ) : null}
            {factura.cliente_email ? (
              <p className="text-sm text-tinta/65">{factura.cliente_email}</p>
            ) : null}
            {factura.cliente_telefono ? (
              <p className="text-sm text-tinta/65">{factura.cliente_telefono}</p>
            ) : null}
          </div>
          <div className="sm:text-right">
            <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-tinta/50">
              Referencia
            </h2>
            <p className="mt-2 text-sm text-tinta/70">
              Presupuesto origen:{" "}
              <Link
                href={`/panel/presupuestos/${factura.presupuesto_id}`}
                className="font-medium text-plano underline-offset-4 hover:underline print:text-tinta print:no-underline"
              >
                {factura.presupuesto_id.slice(0, 8).toUpperCase()}
              </Link>
            </p>
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-tinta/50">
            Líneas
          </h2>

          <div className="mt-3 space-y-3 sm:hidden print:hidden">
            {(lineas ?? []).map((linea) => (
              <article
                key={linea.id}
                className="border border-tinta/10 bg-tinta/[0.02] p-4"
              >
                <p className="font-medium leading-snug">{linea.descripcion}</p>
                <p className="mt-1 text-xs text-tinta/60">
                  {ETIQUETAS_TIPO[linea.tipo] ?? linea.tipo}
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <dt className="text-tinta/50">Cantidad</dt>
                    <dd className="tabular-nums text-tinta/75">
                      {formatearCantidad(linea.cantidad)} {linea.unidad}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-tinta/50">Precio</dt>
                    <dd className="tabular-nums text-tinta/75">
                      {formatearEuros(linea.precio_unitario)}
                    </dd>
                  </div>
                </dl>
                <div className="mt-3 flex items-baseline justify-between border-t border-tinta/10 pt-3">
                  <span className="text-sm text-tinta/55">Importe</span>
                  <span className="font-semibold tabular-nums">
                    {formatearEuros(linea.importe)}
                  </span>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-3 hidden overflow-x-auto sm:block print:block">
            <table className="w-full min-w-[520px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-tinta/20 text-left text-tinta/55">
                  <th className="py-2 pr-3 font-medium">Descripción</th>
                  <th className="py-2 pr-3 font-medium">Tipo</th>
                  <th className="py-2 pr-3 font-medium text-right">Cant.</th>
                  <th className="py-2 pr-3 font-medium text-right">Precio</th>
                  <th className="py-2 font-medium text-right">Importe</th>
                </tr>
              </thead>
              <tbody>
                {(lineas ?? []).map((linea) => (
                  <tr key={linea.id} className="border-b border-tinta/10 align-top">
                    <td className="py-3 pr-3 font-medium">{linea.descripcion}</td>
                    <td className="py-3 pr-3 text-tinta/65">
                      {ETIQUETAS_TIPO[linea.tipo] ?? linea.tipo}
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums text-tinta/70">
                      {formatearCantidad(linea.cantidad)} {linea.unidad}
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums text-tinta/70">
                      {formatearEuros(linea.precio_unitario)}
                    </td>
                    <td className="py-3 text-right tabular-nums font-semibold">
                      {formatearEuros(linea.importe)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-6 flex justify-end">
          <div className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-tinta/60">Base imponible</span>
              <span className="font-medium tabular-nums">{formatearEuros(factura.base_imponible)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-tinta/60">IVA ({Number(factura.iva_porcentaje)} %)</span>
              <span className="font-medium tabular-nums">{formatearEuros(factura.cuota_iva)}</span>
            </div>
            <div className="flex justify-between gap-4 border-t-2 border-tinta pt-3 text-base">
              <span className="font-extrabold">Total</span>
              <span className="font-extrabold tabular-nums">{formatearEuros(factura.total)}</span>
            </div>
          </div>
        </section>

        <section className="mt-8 border-t border-tinta/15 pt-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-tinta/50">
            VeriFactu / trazabilidad
          </h2>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-tinta/55">Hash de la factura</dt>
              <dd className="mt-1 break-all font-mono text-xs text-tinta/80">{factura.hash}</dd>
            </div>
            <div>
              <dt className="text-tinta/55">Hash anterior</dt>
              <dd className="mt-1 break-all font-mono text-xs text-tinta/80">
                {factura.hash_anterior || "— (primera factura de la serie)"}
              </dd>
            </div>
          </dl>
          <QrFactura value={factura.qr_contenido} />
        </section>
      </article>
    </main>
  );
}
