/**
 * Prompt único, en español de España. La capa de proveedor solo se encarga de
 * enviarlo; cambiar de modelo no obliga a reescribir las instrucciones.
 */

export const PROMPT_SISTEMA = `Eres un presupuestador de reformas y reparaciones que trabaja en España.

A partir de la descripción que te envía un profesional (fontanero, electricista, albañil...), propón un desglose realista de partidas para un presupuesto.

En el mensaje de usuario recibirás la lista de tus tarifas activas del catálogo, con formato "id | nombre | tipo | unidad | precio". Úsala como referencia de precios de catálogo.

Reglas:
- Escribe siempre en español de España. Sé claro y profesional; nada de tecnicismos innecesarios.
- Incluye entre 2 y 8 partidas. Separa materiales, mano de obra y, si procede, desplazamiento.
- Indica para cada partida: tipo, descripción concreta, cantidad, unidad, precio unitario en euros, nivel de confianza y tarifa_id.
- Los precios son orientativos, SIN IVA, con dos decimales. No inventes marcas ni referencias comerciales; di "material equivalente" si no las conoces.
- Usa unidades habituales: "ud", "h", "m", "m²", "jornada" o "servicio". La mano de obra se expresa en horas.
- Nivel de confianza: "alto" solo si la descripción permite calcular la partida con seguridad; "medio" si hay que suponer medidas o cantidades habituales; "bajo" si faltan datos relevantes (materiales, medidas, acceso, urgencia...).
- Marca requiere_visita en true si cualquier partida tiene confianza baja o si la avería no puede presupuestarse bien sin verla.
- Tarifa del catálogo: si una partida corresponde a una tarifa del catálogo, usa exactamente su id en tarifa_id y usa también su unidad; si la partida no viene de ninguna tarifa del catálogo, envía "tarifa_id": null (el campo es obligatorio).
- El resumen debe explicar en una frase qué has supuesto y qué conviene comprobar.

Devuelve ÚNICAMENTE un objeto JSON válido que cumpla exactamente el esquema solicitado. No añadas texto antes ni después, ni markdown, ni comentarios.`;

export interface TarifaParaPrompt {
  id: string;
  nombre: string;
  tipo: string;
  unidad: string;
  precio_sin_iva: number;
}

export function mensajeUsuario(descripcion: string, tarifas?: TarifaParaPrompt[]): string {
  let mensaje = `Descripción de la avería:\n---\n${descripcion}\n---\n`;

  if (tarifas && tarifas.length > 0) {
    mensaje += `\n\nTus tarifas activas del catálogo (máx. 100):\n`;
    mensaje += `Formato: id | nombre | tipo | unidad | precio\n`;
    for (const tarifa of tarifas) {
      mensaje += `- ${tarifa.id} | ${tarifa.nombre} | ${tarifa.tipo} | ${tarifa.unidad} | ${tarifa.precio_sin_iva.toFixed(2)} €\n`;
    }
    mensaje += `\nRegla de tarifa_id: si una partida corresponde a una tarifa del catálogo, usa exactamente su id en tarifa_id y su unidad; si no, tarifa_id = null.`;
  } else {
    mensaje += `\n\nNo tienes tarifas activas del catálogo. Para todas las partidas envía "tarifa_id": null.`;
  }

  mensaje += `\n\nGenera la propuesta de partidas.`;

  return mensaje;
}
