import type { EstadoPresupuesto, TipoPartida } from "@/lib/presupuestos";

export type PartidaPublica = {
  orden: number;
  tipo: TipoPartida;
  descripcion: string;
  cantidad: number;
  unidad: string;
  precio_unitario: number;
  importe: number;
};

export type ProfesionalPublico = {
  nombre: string;
  nombre_fiscal: string | null;
  nif: string | null;
  direccion: string | null;
  cp: string | null;
  ciudad: string | null;
  provincia: string | null;
  telefono: string | null;
  email: string | null;
};

/**
 * Contrato curado de la RPC obtener_presupuesto_publico. No incluye ids,
 * confianza ni ningún dato interno del presupuesto.
 */
export type PresupuestoPublico = {
  titulo: string;
  estado: EstadoPresupuesto;
  profesional: ProfesionalPublico;
  cliente_nombre: string | null;
  partidas: PartidaPublica[];
  base_imponible: number;
  iva_porcentaje: number;
  cuota_iva: number;
  total: number;
  validez_dias: number;
  enviado_en: string | null;
  fecha_limite: string | null;
  respondido_en: string | null;
  notas: string | null;
  requiere_visita: boolean;
  puede_responder: boolean;
  caducado: boolean;
};

export function esPresupuestoPublico(
  valor: unknown,
): valor is PresupuestoPublico {
  if (!valor || typeof valor !== "object") {
    return false;
  }

  const datos = valor as Partial<PresupuestoPublico>;

  return (
    typeof datos.titulo === "string" &&
    typeof datos.estado === "string" &&
    typeof datos.total === "number" &&
    typeof datos.base_imponible === "number" &&
    typeof datos.iva_porcentaje === "number" &&
    typeof datos.cuota_iva === "number" &&
    Array.isArray(datos.partidas) &&
    typeof datos.profesional === "object" &&
    datos.profesional !== null
  );
}
