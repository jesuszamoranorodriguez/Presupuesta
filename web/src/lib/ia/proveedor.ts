import type { PropuestaIA } from "./esquema";

/** Implementado por cada proveedor (Groq, Gemini, ...). */
export interface ProveedorIA {
  /** Identificador interno del adaptador, p. ej. "groq". */
  readonly nombre: string;
  /** Modelo concreto usado, p. ej. "openai/gpt-oss-120b". */
  readonly modelo: string;
  generarPartidas(descripcion: string): Promise<PropuestaIA>;
}

/** Error de proveedor ya traducido a un mensaje seguro para la interfaz. */
export class ErrorIA extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "ErrorIA";
  }
}
