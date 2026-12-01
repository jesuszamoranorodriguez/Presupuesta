import "server-only";

import { esquemaJsonIA, esquemaPropuestaIA } from "../esquema";
import type { PropuestaIA } from "../esquema";
import { ErrorIA, type ProveedorIA } from "../proveedor";
import { mensajeUsuario, PROMPT_SISTEMA } from "../prompt";

const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

type RespuestaGroq = {
  choices?: { message?: { content?: string } }[];
  error?: { message?: string };
};

/** Adaptador Groq: usa su API compatible con OpenAI y structured outputs. */
export function crearProveedorGroq(): ProveedorIA {
  const clave = process.env.GROQ_API_KEY;
  const modelo = process.env.GROQ_MODEL?.trim();

  if (!modelo) {
    throw new ErrorIA(
      "Falta el modelo de Groq. Revisa GROQ_MODEL en la configuración del servidor.",
    );
  }

  return {
    nombre: "groq",
    modelo,

    async generarPartidas(descripcion: string): Promise<PropuestaIA> {
      if (!clave) {
        throw new ErrorIA(
          "Falta la clave de Groq. Revisa GROQ_API_KEY en la configuración del servidor.",
        );
      }

      let respuesta: Response;

      try {
        respuesta = await fetch(ENDPOINT, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${clave}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: modelo,
            messages: [
              { role: "system", content: PROMPT_SISTEMA },
              { role: "user", content: mensajeUsuario(descripcion) },
            ],
            temperature: 0.3,
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "propuesta_presupuesto",
                strict: true,
                schema: esquemaJsonIA,
              },
            },
          }),
          signal: AbortSignal.timeout(60_000),
        });
      } catch {
        throw new ErrorIA(
          "No hemos podido conectar con Groq. Inténtalo de nuevo en unos segundos.",
        );
      }

      if (!respuesta.ok) {
        let detalle = "";

        try {
          const cuerpo = (await respuesta.json()) as RespuestaGroq;
          detalle = cuerpo.error?.message?.slice(0, 200) ?? "";
        } catch {
          // La respuesta no era JSON; seguimos con el mensaje genérico.
        }

        throw new ErrorIA(
          detalle
            ? `Groq ha devuelto un error (${respuesta.status}): ${detalle}`
            : `Groq ha devuelto un error (${respuesta.status}). Inténtalo de nuevo.`,
        );
      }

      let cuerpo: RespuestaGroq;

      try {
        cuerpo = (await respuesta.json()) as RespuestaGroq;
      } catch {
        throw new ErrorIA("Groq ha devuelto una respuesta ilegible.");
      }

      const contenido = cuerpo.choices?.[0]?.message?.content;

      if (typeof contenido !== "string") {
        throw new ErrorIA("Groq no ha devuelto ninguna propuesta.");
      }

      let datos: unknown;

      try {
        datos = JSON.parse(contenido);
      } catch {
        throw new ErrorIA("La propuesta de Groq no era un JSON válido.");
      }

      const resultado = esquemaPropuestaIA.safeParse(datos);

      if (!resultado.success) {
        throw new ErrorIA(
          "La propuesta de Groq no tenía el formato esperado. Vuelve a generarla.",
        );
      }

      return resultado.data;
    },
  };
}
