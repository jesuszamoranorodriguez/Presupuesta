"use client";

import { useEffect, useRef, useState } from "react";

import { Boton, clasesBoton, type VarianteBoton } from "@/components/ui/Boton";

type Props = {
  url: string;
  mensajeWhatsApp: string;
  abierto?: boolean;
  etiqueta?: string;
  variante?: VarianteBoton;
};

export function CompartirEnlace({
  url,
  mensajeWhatsApp,
  abierto = false,
  etiqueta = "Compartir enlace",
  variante = "secundario",
}: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const [copiado, setCopiado] = useState(false);
  const [errorCopia, setErrorCopia] = useState("");

  useEffect(() => {
    if (abierto && dialogo.current && !dialogo.current.open) {
      dialogo.current.showModal();
    }
  }, [abierto]);

  function abrir() {
    setErrorCopia("");
    setCopiado(false);

    if (dialogo.current && !dialogo.current.open) {
      dialogo.current.showModal();
    }
  }

  function cerrar() {
    dialogo.current?.close();
  }

  async function copiar() {
    setErrorCopia("");

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        campo.current?.select();
        document.execCommand("copy");
      }

      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2500);
    } catch {
      setErrorCopia(
        "No hemos podido copiar el enlace. Selecciónalo y cópialo a mano.",
      );
      campo.current?.focus();
      campo.current?.select();
    }
  }

  const whatsapp = `https://wa.me/?text=${encodeURIComponent(mensajeWhatsApp)}`;

  return (
    <>
      <Boton type="button" variante={variante} onClick={abrir}>
        {etiqueta}
      </Boton>

      <dialog
        ref={dialogo}
        aria-labelledby="titulo-compartir"
        aria-describedby="descripcion-compartir"
        className="dialogo m-auto w-[min(92vw,34rem)] border border-tinta/20 bg-papel p-0 text-tinta"
      >
        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-plano">
                Enlace público
              </p>
              <h2
                id="titulo-compartir"
                className="mt-1 text-2xl font-extrabold tracking-tight"
              >
                Compartir presupuesto
              </h2>
            </div>
            <button
              type="button"
              onClick={cerrar}
              aria-label="Cerrar"
              className="-mr-2 -mt-2 flex h-9 w-9 shrink-0 items-center justify-center text-xl text-tinta/55 hover:text-tinta"
            >
              ×
            </button>
          </div>

          <p
            id="descripcion-compartir"
            className="mt-3 text-sm leading-relaxed text-tinta/70"
          >
            Tu cliente puede abrir este enlace sin crear ninguna cuenta, ver el
            presupuesto y aceptarlo o rechazarlo.
          </p>

          <label
            htmlFor="enlace-publico"
            className="mt-5 block text-sm font-semibold"
          >
            Enlace para el cliente
          </label>
          <input
            ref={campo}
            id="enlace-publico"
            readOnly
            value={url}
            onFocus={(evento) => evento.currentTarget.select()}
            className="mt-1.5 w-full border border-tinta/25 bg-white px-3 py-2.5 text-sm text-tinta/80 focus:border-plano"
          />

          {errorCopia ? (
            <p role="alert" className="mt-2 text-sm text-senal">
              {errorCopia}
            </p>
          ) : null}

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Boton type="button" onClick={copiar}>
              {copiado ? "Enlace copiado" : "Copiar enlace"}
            </Boton>
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className={clasesBoton("secundario", "w-full")}
            >
              Compartir por WhatsApp
            </a>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-tinta/55">
            WhatsApp abrirá la app en el móvil o WhatsApp Web en el ordenador.
            El mensaje ya incluye el enlace.
          </p>
        </div>
      </dialog>
    </>
  );
}
