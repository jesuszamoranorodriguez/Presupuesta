import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { Aviso } from "@/components/ui/Aviso";
import { EnlaceBoton, clasesBoton } from "@/components/ui/Boton";
import { EsqueletoPagina } from "@/components/ui/EsqueletoPagina";
import { TarjetaTarifa } from "@/components/tarifas/TarjetaTarifa";
import { FormularioTarifa } from "@/components/tarifas/FormularioTarifa";
import { FiltrosTarifas } from "@/components/tarifas/FiltrosTarifas";
import { requerirSesion, perfilCompleto } from "@/lib/auth";
import { listarTarifas, toggleActivaTarifa } from "@/actions/tarifas";

export const metadata: Metadata = {
  title: "Tarifas — Presupuesta",
};

type Tono = "exito" | "error" | "aviso" | "info";

type Props = {
  searchParams: Promise<{
    busqueda?: string;
    tipo?: string;
    solo_activas?: string;
    pagina?: string;
    creado?: string;
    actualizado?: string;
    error?: string;
    id?: string;
    editar?: string;
    nueva?: string;
  }>;
};

export default function Tarifas({ searchParams }: Props) {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ContenidoTarifas searchParams={searchParams} />
    </Suspense>
  );
}

async function ContenidoTarifas({ searchParams }: Props) {
  const { perfil } = await requerirSesion();

  if (!perfil || !perfilCompleto(perfil)) {
    redirect("/onboarding");
  }

  const parametros = await searchParams;

  // Leer tarifas con filtros
  const formData = new FormData();
  if (parametros.busqueda) formData.set("busqueda", parametros.busqueda);
  if (parametros.tipo) formData.set("tipo", parametros.tipo);
  if (parametros.solo_activas) formData.set("solo_activas", parametros.solo_activas);
  if (parametros.pagina) formData.set("pagina", parametros.pagina);
  formData.set("por_pagina", "20");

  const resultado = await listarTarifas({}, formData);
  const data = resultado.data;
  const tarifas = data?.tarifas ?? [];
  const total = data?.total ?? 0;
  const pagina = data?.pagina ?? 1;
  const total_paginas = data?.total_paginas ?? 1;

  const mensajes: { tono: Tono; texto: string }[] = [];

  if (parametros.creado === "1") {
    mensajes.push({ tono: "exito", texto: "Tarifa creada correctamente." });
  }
  if (parametros.actualizado === "1") {
    mensajes.push({ tono: "exito", texto: "Tarifa actualizada correctamente." });
  }
  if (parametros.error) {
    mensajes.push({ tono: "error", texto: parametros.error });
  }

  const searchParamsActuales = new URLSearchParams(
    Object.entries(parametros)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, v]),
  );

  return (
    <main id="contenido" className="mx-auto max-w-5xl px-5 py-10 sm:px-8 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="text-balance text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-4xl">
            Tarifas
          </h1>
          <p className="mt-2 max-w-xl leading-relaxed text-tinta/70">
            Gestiona tus precios habituales de materiales y mano de obra. La IA los
            usará para sugerir partidas con precios reales.
          </p>
        </div>

        <EnlaceBoton
          href="/panel/tarifas?nueva=1"
          variante="primario"
        >
          Nueva tarifa
        </EnlaceBoton>
      </div>

      {mensajes.map((mensaje) => (
        <Aviso key={mensaje.texto} tono={mensaje.tono} className="mt-6">
          {mensaje.texto}
        </Aviso>
      ))}

      {/* Búsqueda y filtros - Componente cliente */}
      <FiltrosTarifas
        busqueda={parametros.busqueda}
        tipo={parametros.tipo}
        soloActivas={parametros.solo_activas}
      />

      <p className="mt-4 text-sm text-tinta/60">
        {total === 0
          ? "No hay tarifas."
          : `Mostrando ${tarifas.length} de ${total} tarifa${total !== 1 ? "s" : ""}.`}
      </p>

      {/* Formulario crear/editar tarifa */}
      {(parametros.nueva === "1" || parametros.editar) && (
        <section className="mt-8 border border-tinta/20 bg-white p-5 sm:p-6">
          <FormularioTarifa
            tarifaId={parametros.editar}
            cancelarUrl="/panel/tarifas"
          />
        </section>
      )}

      {/* Listado de tarifas */}
      <section aria-label="Listado de tarifas" className="mt-8">
        {tarifas.length === 0 ? (
          <div className="border border-dashed border-tinta/30 px-5 py-10 text-center">
            <p className="font-semibold">Todavía no tienes tarifas.</p>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-tinta/65">
              Crea tu primera tarifa para que la IA pueda usar tus precios habituales
              al generar presupuestos.
            </p>
            <EnlaceBoton href="/panel/tarifas?nueva=1" className="mt-5">
              Crear la primera tarifa
            </EnlaceBoton>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tarifas.map((tarifa) => (
                <TarjetaTarifa
                  key={tarifa.id}
                  tarifa={tarifa}
                  onToggle={(activa) =>
                    toggleActivaTarifa({}, appendFormData({ id: tarifa.id, activa: String(activa) }))
                  }
                  editarUrl={`/panel/tarifas?editar=${tarifa.id}`}
                />
              ))}
            </div>

            {/* Paginación */}
            {total_paginas > 1 && (
              <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Paginación">
                {pagina > 1 && (
                  <a
                    href={`/panel/tarifas?${new URLSearchParams({ ...Object.fromEntries(searchParamsActuales), pagina: String(pagina - 1) })}`}
                    className={clasesBoton("sutil")}
                  >
                    Anterior
                  </a>
                )}
                <span className="px-3 text-sm font-medium text-tinta">
                  Página {pagina} de {total_paginas}
                </span>
                {pagina < total_paginas && (
                  <a
                    href={`/panel/tarifas?${new URLSearchParams({ ...Object.fromEntries(searchParamsActuales), pagina: String(pagina + 1) })}`}
                    className={clasesBoton("sutil")}
                  >
                    Siguiente
                  </a>
                )}
              </nav>
            )}
          </>
        )}
      </section>
    </main>
  );
}

function appendFormData(data: Record<string, string>) {
  const formData = new FormData();
  Object.entries(data).forEach(([key, value]) => formData.append(key, value));
  return formData;
}