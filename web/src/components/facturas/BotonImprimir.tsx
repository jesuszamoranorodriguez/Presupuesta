"use client";

export function BotonImprimir() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center justify-center border border-tinta bg-tinta px-4 py-2 text-sm font-semibold text-papel transition-colors hover:bg-plano print:hidden"
    >
      Imprimir factura
    </button>
  );
}
