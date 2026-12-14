"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useCallback } from "react";

const TIPOS_PARTIDA = ["material", "mano_obra", "desplazamiento", "otro"] as const;
const ETIQUETAS_TIPO = {
  material: "Material",
  mano_obra: "Mano de obra",
  desplazamiento: "Desplazamiento",
  otro: "Otro",
} as const;

type Props = {
  busqueda?: string;
  tipo?: string;
  soloActivas?: string;
};

export function FiltrosTarifas({ busqueda, tipo, soloActivas }: Props) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const actualizarFiltros = useCallback(
    (nuevosParams: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(nuevosParams).forEach(([key, value]) => {
        if (value === "" || value === undefined || value === null) {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      });
      // Resetear a página 1 al cambiar filtros
      params.set("pagina", "1");
      router.push(`/panel/tarifas?${params.toString()}`);
    },
    [searchParams, router],
  );

  const handleBusquedaChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      actualizarFiltros({ busqueda: e.target.value });
    },
    [actualizarFiltros],
  );

  const handleTipoChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      actualizarFiltros({ tipo: e.target.value });
    },
    [actualizarFiltros],
  );

  const handleSoloActivasChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      actualizarFiltros({ solo_activas: e.target.checked ? "true" : "false" });
    },
    [actualizarFiltros],
  );

  const hayFiltrosActivos =
    (busqueda && busqueda !== "") ||
    (tipo && tipo !== "todos") ||
    soloActivas === "false";

  return (
    <section className="mt-8 border border-tinta/20 bg-white p-5 sm:p-6">
      <form className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
        <div className="flex-1">
          <label htmlFor="busqueda" className="block text-sm font-semibold text-tinta">
            Buscar por nombre
          </label>
          <input
            id="busqueda"
            name="busqueda"
            type="search"
            value={busqueda ?? ""}
            onChange={handleBusquedaChange}
            placeholder="Ej. pintura, cable, desplazamiento…"
            className="mt-2 block w-full border border-tinta/25 bg-white px-3 py-2.5 text-base text-tinta placeholder:text-tinta/40 focus:border-plano"
          />
        </div>

        <div className="flex-1">
          <label htmlFor="tipo" className="block text-sm font-semibold text-tinta">
            Filtrar por tipo
          </label>
          <select
            id="tipo"
            name="tipo"
            value={tipo ?? "todos"}
            onChange={handleTipoChange}
            className="mt-2 block w-full border border-tinta/25 bg-white px-3 py-2.5 text-base text-tinta focus:border-plano"
          >
            <option value="todos">Todos los tipos</option>
            {TIPOS_PARTIDA.map((tipoItem) => (
              <option key={tipoItem} value={tipoItem}>
                {ETIQUETAS_TIPO[tipoItem]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-medium text-tinta cursor-pointer">
            <input
              type="checkbox"
              name="solo_activas"
              checked={soloActivas !== "false"}
              onChange={handleSoloActivasChange}
              className="h-4 w-4 border-tinta/25 rounded focus:ring-plano"
            />
            Solo activas
          </label>

          {hayFiltrosActivos ? (
            <button
              type="button"
              onClick={() => actualizarFiltros({ busqueda: "", tipo: "", solo_activas: "" })}
              className="text-sm font-medium text-plano underline-offset-4 hover:underline"
            >
              Limpiar filtros
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}