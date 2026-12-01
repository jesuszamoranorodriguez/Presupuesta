import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Enlace no válido — Presupuesta",
  robots: { index: false, follow: false },
};

export default function PresupuestoNoEncontrado() {
  return (
    <div className="min-h-dvh bg-papel">
      <header className="border-b border-tinta/15">
        <div className="mx-auto max-w-3xl px-5 py-4 sm:px-8">
          <Link href="/" className="text-lg font-extrabold tracking-tight">
            Presupuesta
          </Link>
        </div>
      </header>

      <main
        id="contenido"
        className="mx-auto max-w-3xl px-5 py-16 sm:px-8"
      >
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-plano">
          Enlace no válido
        </p>
        <h1 className="mt-2 text-balance text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-4xl">
          Este presupuesto no está disponible.
        </h1>
        <p className="mt-4 max-w-xl leading-relaxed text-tinta/70">
          El enlace puede ser incorrecto, haber caducado o pertenecer a un
          presupuesto que todavía no se ha enviado. Pide al profesional que te
          comparta un enlace nuevo.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex border border-tinta/30 bg-white px-4 py-2.5 text-sm font-semibold text-tinta hover:border-tinta"
        >
          Volver al inicio
        </Link>
      </main>
    </div>
  );
}
