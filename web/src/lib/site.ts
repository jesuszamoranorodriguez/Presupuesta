const SITIO_POR_DEFECTO = "http://localhost:3000";

/**
 * URL absoluta del enlace público. En producción, NEXT_PUBLIC_SITE_URL debe
 * apuntar al dominio real; el valor por defecto solo sirve en local.
 */
export function urlPublicaPresupuesto(token: string): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || SITIO_POR_DEFECTO).replace(
    /\/+$/,
    "",
  );

  return `${base}/p/${token}`;
}
