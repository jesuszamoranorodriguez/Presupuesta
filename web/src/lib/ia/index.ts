import "server-only";

import { esquemaPropuestaIA, type PropuestaIA } from "./esquema";
import { ErrorIA, type ProveedorIA } from "./proveedor";
import { crearProveedorGroq } from "./proveedores/groq";

export type ResultadoGeneracion = {
  propuesta: PropuestaIA;
  proveedor: string;
  modelo: string;
};

/**
 * Único punto por el que el resto de la app habla con la IA.
 * Para volver a Gemini basta con añadir un adaptador aquí y cambiar
 * IA_PROVEEDOR; ni las actions ni los componentes necesitan cambios.
 */
function proveedorActivo(): ProveedorIA {
  const nombre = process.env.IA_PROVEEDOR?.trim() || "groq";

  switch (nombre) {
    case "groq":
      return crearProveedorGroq();
    default:
      throw new ErrorIA(
        `El proveedor de IA «${nombre}» no está implementado. Usa groq.`,
      );
  }
}

export async function generarPropuestaIA(
  prompt: string,
): Promise<ResultadoGeneracion> {
  const proveedor = proveedorActivo();

  // Doble comprobación: el adaptador valida y aquí se valida de nuevo.
  const propuesta = esquemaPropuestaIA.parse(
    await proveedor.generarPartidas(prompt),
  );

  return {
    propuesta,
    proveedor: proveedor.nombre,
    modelo: proveedor.modelo,
  };
}

export {
  esquemaDescripcionIA,
  esquemaPartidaPropuesta,
  esquemaPropuestaGuardada,
  esquemaPropuestaIA,
} from "./esquema";
export type {
  PartidaPropuesta,
  PropuestaGuardada,
  PropuestaIA,
  NivelConfianzaIA,
} from "./esquema";
export { ErrorIA } from "./proveedor";
