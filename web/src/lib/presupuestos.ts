import type { Database } from "@/types/database";

export type EstadoPresupuesto =
  Database["public"]["Enums"]["estado_presupuesto"];
export type TipoPartida = Database["public"]["Enums"]["tipo_partida"];
export type NivelConfianza = Database["public"]["Enums"]["nivel_confianza"];
export type OrigenPartida = Database["public"]["Enums"]["origen_partida"];

export type TipoEventoPresupuesto =
  | "creado"
  | "ia_generada"
  | "editado"
  | "validado"
  | "enviado"
  | "aceptado"
  | "rechazado"
  | "caducado"
  | "facturado";

export type ActorEventoPresupuesto = "profesional" | "cliente" | "sistema";

export const ETIQUETAS_EVENTO: Record<TipoEventoPresupuesto, string> = {
  creado: "Presupuesto creado",
  ia_generada: "Partidas generadas con IA",
  editado: "Presupuesto editado",
  validado: "Validado por el profesional",
  enviado: "Enviado al cliente",
  aceptado: "Aceptado por el cliente",
  rechazado: "Rechazado por el cliente",
  caducado: "Caducado sin respuesta",
  facturado: "Convertido en factura",
};

export const ETIQUETAS_ACTOR: Record<ActorEventoPresupuesto, string> = {
  profesional: "Profesional",
  cliente: "Cliente",
  sistema: "Sistema",
};

export const ETIQUETAS_ESTADO: Record<EstadoPresupuesto, string> = {
  borrador: "Borrador",
  generando: "Generando",
  revisado: "Revisado",
  enviado: "Enviado",
  aceptado: "Aceptado",
  rechazado: "Rechazado",
  caducado: "Caducado",
  facturado: "Facturado",
};

export const ETIQUETAS_TIPO: Record<TipoPartida, string> = {
  material: "Material",
  mano_obra: "Mano de obra",
  desplazamiento: "Desplazamiento",
  otro: "Otro",
};

export const ETIQUETAS_ORIGEN: Record<OrigenPartida, string> = {
  ia: "IA",
  manual: "Manual",
  catalogo: "Del catálogo",
};

export const TIPOS_PARTIDA = [
  "material",
  "mano_obra",
  "desplazamiento",
  "otro",
] as const;

export const FILTROS_ESTADO: { valor: "" | EstadoPresupuesto; etiqueta: string }[] =
  [
    { valor: "", etiqueta: "Todos" },
    { valor: "borrador", etiqueta: "Borradores" },
    { valor: "revisado", etiqueta: "Revisados" },
    { valor: "enviado", etiqueta: "Enviados" },
    { valor: "aceptado", etiqueta: "Aceptados" },
    { valor: "facturado", etiqueta: "Facturados" },
  ];

export function esEstadoFiltrable(
  valor: string | undefined,
): valor is EstadoPresupuesto {
  return (
    !!valor &&
    (Object.keys(ETIQUETAS_ESTADO) as EstadoPresupuesto[]).includes(
      valor as EstadoPresupuesto,
    )
  );
}

/**
 * Solo se pueden tocar las líneas de un presupuesto que todavía no ha salido
 * hacia el cliente. La base de datos bloquea además los aceptados y facturados.
 */
export function esEditable(estado: EstadoPresupuesto): boolean {
  return estado === "borrador" || estado === "revisado";
}

export function esCerrado(estado: EstadoPresupuesto): boolean {
  return (
    estado === "enviado" ||
    estado === "aceptado" ||
    estado === "rechazado" ||
    estado === "caducado" ||
    estado === "facturado"
  );
}

/** Estados en los que el enlace público ya se puede compartir. */
export function tieneEnlacePublico(estado: EstadoPresupuesto): boolean {
  return esCerrado(estado);
}

/** Fecha límite de respuesta: envío + validez en días. */
export function fechaLimiteRespuesta(
  enviadoEn: string | null,
  validezDias: number,
): Date | null {
  if (!enviadoEn) {
    return null;
  }

  const fecha = new Date(enviadoEn);

  if (Number.isNaN(fecha.getTime())) {
    return null;
  }

  fecha.setDate(fecha.getDate() + validezDias);

  return fecha;
}
