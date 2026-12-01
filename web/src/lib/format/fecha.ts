const formatoFecha = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Madrid",
});

const formatoFechaHora = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Madrid",
});

export function formatearFecha(valor: string | Date): string {
  return formatoFecha.format(typeof valor === "string" ? new Date(valor) : valor);
}

export function formatearFechaHora(valor: string | Date): string {
  return formatoFechaHora.format(
    typeof valor === "string" ? new Date(valor) : valor,
  );
}
