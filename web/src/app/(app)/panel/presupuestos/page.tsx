import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { InsigniaEstado } from "@/components/presupuestos/InsigniaEstado";
import { Aviso } from "@/components/ui/Aviso";
import { Boton, EnlaceBoton } from "@/components/ui/Boton";
import { EsqueletoPagina } from "@/components/ui/EsqueletoPagina";
import { perfilCompleto, requerirSesion } from "@/lib/auth";
import { formatearFecha } from "@/lib/format/fecha";
import { formatearEuros } from "@/lib/format/moneda";
import {
  FILTROS_ESTADO,
  type EstadoPresupuesto,
} from "@/lib/presupuestos";
import {
  resumenCifras,
  sanearBusqueda,
  validarParametrosPresupuestos,
} from "@/lib/presupuestos-filtros";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Presupuestos — Presupuesta",
};

type Props = {
  searchParams: Promise<{
    estado?: string;
    q?: string;
    eliminado?: string;
    sort?: string;
    direction?: string;
  }>;
};

export default function Presupuestos({ searchParams }: Props) {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoPresupuestos searchParams={searchParams} />
    </Suspense>
  );
}

async function ContenidoPresupuestos({ searchParams }: Props) {
  const { perfil } = await requerirSesion();

  if (!perfil || !perfilCompleto(perfil)) {
    redirect("/onboarding");
  }

  const parametros = await searchParams;

  // 1.1 — Validar parámetros de URL con Zod en el servidor.
  const validado = validarParametrosPresupuestos({
    q: parametros.q,
    estado: parametros.estado,
    sort: parametros.sort,
    direction: parametros.direction,
  });

  const q = sanearBusqueda(validado.q);
  const estado = validado.estado ?? undefined;
  const sort = validado.sort ?? "creado_en";
  const direction = validado.direction ?? "desc";

  const supabase = await createClient();

  // 1.6 — Mantener el reseteo de presupuestos caducados.
  await supabase.rpc("caducar_presupuestos_vencidos");

  // 1.2 — Búsqueda unificada en dos pasos (clientes primero, luego presupuestos).
  let clientesIds: string[] = [];
  if (q) {
    const { data: clientes } = await supabase
      .from("clientes")
      .select("id")
      .ilike("nombre", `%${q}%`);

    clientesIds = (clientes ?? []).map((cliente) => cliente.id);
  }

  let consulta = supabase
    .from("presupuestos")
    .select(
      "id, titulo, estado, total, creado_en, actualizado_en, cliente:clientes(nombre)",
    );

  // 1.3 — Filtro por estado (ignorar valores inválidos).
  if (estado) {
    consulta = consulta.eq("estado", estado as EstadoPresupuesto);
  }

  // 1.2 (paso 2) — Presupuestos con titulo ilike O cliente_id in los IDs.
  const filtros: string[] = [];

  if (q) {
    filtros.push(`titulo.ilike.%${q}%`);
  }

  if (clientesIds.length) {
    filtros.push(`cliente_id.in.(${clientesIds.join(",")})`);
  }

  if (filtros.length) {
    consulta = consulta.or(filtros.join(","));
  }

  // 1.4 — Ordenación por creado_en o total, asc/desc (fecha desc por defecto).
  consulta = consulta.order(sort, { ascending: direction === "asc" });

  const { data: presupuestos } = await consulta;
  const filas = presupuestos ?? [];

  // 1.5 — Resumen de 3 cifras (solo tabla presupuestos, sin facturas).
  const resumen = await resumenCifras(supabase, {
    estado: estado ?? undefined,
    q,
    clientesIds,
  });

  const hayFiltros = Boolean(estado || q);

  const hrefFiltro = (valor: string) => {
    const parametrosFiltro = new URLSearchParams();

    if (valor) {
      parametrosFiltro.set("estado", valor);
    }

    if (q) {
      parametrosFiltro.set("q", q);
    }

    if (sort) {
      parametrosFiltro.set("sort", sort);
    }

    if (direction) {
      parametrosFiltro.set("direction", direction);
    }

    const cadena = parametrosFiltro.toString();

    return `/panel/presupuestos${cadena ? `?${cadena}` : ""}`;
  };

  return (
    <main
      id="contenido"
      className="mx-auto max-w-5xl px-5 py-10 sm:px-8 lg:py-14"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="text-balance text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-4xl">
            Presupuestos
          </h1>
          <p className="mt-2 max-w-xl leading-relaxed text-tinta/70">
            Todo lo que has presupuestado, con su estado y su total. Abre uno
            para revisar las partidas o cambiar el IVA.
          </p>
        </div>

        <EnlaceBoton href="/panel/presupuestos/nuevo">
          Nuevo presupuesto
        </EnlaceBoton>
      </div>

      {parametros.eliminado === "1" ? (
        <Aviso tono="exito" className="mt-6">
          Presupuesto eliminado.
        </Aviso>
      ) : null}

      {/* 1.5 — Resumen de 3 cifras arriba del listado. */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="border border-tinta/15 rounded-lg p-4">
          <p className="text-sm text-tinta/50 uppercase tracking-wider font-semibold">
            Pendiente de respuesta
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {formatearEuros(resumen.pendienteRespuesta)}
          </p>
        </div>
        <div className="border border-tinta/15 rounded-lg p-4">
          <p className="text-sm text-tinta/50 uppercase tracking-wider font-semibold">
            Aceptado sin facturar
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {formatearEuros(resumen.aceptadoSinFacturar)}
          </p>
        </div>
        <div className="border border-tinta/15 rounded-lg p-4">
          <p className="text-sm text-tinta/50 uppercase tracking-wider font-semibold">
            Facturado
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {formatearEuros(resumen.facturado)}
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {FILTROS_ESTADO.map((filtro) => {
          const activo = (estado ?? "") === filtro.valor;

          return (
            <Link
              key={filtro.valor || "todos"}
              href={hrefFiltro(filtro.valor)}
              aria-current={activo ? "page" : undefined}
              className={`border px-3 py-1.5 text-sm font-medium transition-colors ${
                activo
                  ? "border-tinta bg-tinta text-papel"
                  : "border-tinta/25 bg-white text-tinta/70 hover:border-tinta hover:text-tinta"
              }`}
            >
              {filtro.etiqueta}
            </Link>
          );
        })}
      </div>

      <form
        method="get"
        action="/panel/presupuestos"
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4"
      >
        {estado ? <input type="hidden" name="estado" value={estado} /> : null}
        {q ? <input type="hidden" name="q" value={q} /> : null}

        <div className="flex flex-col sm:flex-row sm:items-end gap-2 w-full">
          <label htmlFor="buscar-presupuestos" className="sr-only">
            Buscar presupuestos
          </label>
          <input
            id="buscar-presupuestos"
            name="q"
            type="search"
            defaultValue={q ?? ""}
            placeholder="Buscar por título o cliente"
            className="min-w-0 flex-1 border border-tinta/25 bg-white px-3 py-2 text-base text-tinta placeholder:text-tinta/40 focus:border-plano"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-2 w-full sm:w-auto">
          <label htmlFor="orden-por" className="sr-only">
            Ordenar por
          </label>
          <select
            id="orden-por"
            name="sort"
            defaultValue={sort}
            className="border border-tinta/25 bg-white px-3 py-2 text-base text-tinta focus:border-plano flex-1 sm:w-auto"
          >
            <option value="creado_en">Fecha</option>
            <option value="total">Importe</option>
          </select>

          <label htmlFor="orden-direccion" className="sr-only">
            Dirección
          </label>
          <select
            id="orden-direccion"
            name="direction"
            defaultValue={direction}
            className="border border-tinta/25 bg-white px-3 py-2 text-base text-tinta focus:border-plano flex-1 sm:w-auto"
          >
            <option value="desc">Descendente</option>
            <option value="asc">Ascendente</option>
          </select>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-2 w-full sm:w-auto">
          <Boton type="submit" variante="secundario" className="w-full sm:w-auto">
            Buscar
          </Boton>

          {hayFiltros ? (
            <Link
              href="/panel/presupuestos"
              className="px-2 py-2 text-sm font-medium text-plano underline-offset-4 hover:underline"
            >
              Limpiar
            </Link>
          ) : null}
        </div>
      </form>

      <div className="mt-8 flex items-baseline justify-between gap-4">
        <p className="text-sm text-tinta/55">
          {filas.length}{" "}
          {filas.length === 1 ? "presupuesto" : "presupuestos"}
          {hayFiltros ? " con este filtro" : ""}
        </p>
      </div>

      {filas.length ? (
        <ul className="mt-2 border-t border-tinta/15">
          {filas.map((presupuesto) => (
            <li key={presupuesto.id} className="border-b border-tinta/10">
              <Link
                href={`/panel/presupuestos/${presupuesto.id}`}
                className="group block py-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="truncate font-semibold group-hover:underline">
                      {presupuesto.titulo}
                    </p>
                    <p className="mt-0.5 truncate text-sm text-tinta/60">
                      {presupuesto.cliente?.nombre ?? "Sin cliente"}
                    </p>
                  </div>
                  <p className="shrink-0 font-semibold tabular-nums">
                    {formatearEuros(presupuesto.total)}
                  </p>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <InsigniaEstado estado={presupuesto.estado} />
                  <span className="text-xs text-tinta/50">
                    Creado el {formatearFecha(presupuesto.creado_en)}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : hayFiltros ? (
        <div className="mt-2 border border-dashed border-tinta/30 px-5 py-10 text-center">
          <p className="font-semibold">No hay presupuestos con ese filtro.</p>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-tinta/65">
            Prueba con otro estado o quita la búsqueda para verlos todos.
          </p>
          <Link
            href="/panel/presupuestos"
            className="mt-5 inline-flex text-sm font-semibold text-plano underline-offset-4 hover:underline"
          >
            Ver todos
          </Link>
        </div>
      ) : (
        <div className="mt-2 border border-dashed border-tinta/30 px-5 py-10 text-center">
          <p className="font-semibold">Todavía no hay presupuestos.</p>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-tinta/65">
            Crea el primero a mano: pones las partidas, eliges el IVA y los
            totales se calculan solos.
          </p>
          <EnlaceBoton
            href="/panel/presupuestos/nuevo"
            className="mt-5"
          >
            Crear el primero
          </EnlaceBoton>
        </div>
      )}
    </main>
  );
}
