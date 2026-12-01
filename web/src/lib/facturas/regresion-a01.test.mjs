import assert from "node:assert/strict";
import test from "node:test";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

test("A-01: no hay eventos facturado duplicados sin factura_id", { skip: !url || !key }, async () => {
  const endpoint = `${url}/rest/v1/presupuesto_eventos?select=id,presupuesto_id,datos&tipo=eq.facturado&limit=500`;
  const res = await fetch(endpoint, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
    },
  });
  assert.equal(res.ok, true, `HTTP ${res.status}`);
  const eventos = await res.json();
  const porPresupuesto = new Map();
  for (const e of eventos) {
    const lista = porPresupuesto.get(e.presupuesto_id) ?? [];
    lista.push(e);
    porPresupuesto.set(e.presupuesto_id, lista);
  }
  for (const [presupuestoId, lista] of porPresupuesto) {
    assert.equal(lista.length, 1, `Presupuesto ${presupuestoId} tiene ${lista.length} eventos facturado`);
    assert.ok(lista[0].datos?.factura_id, `Evento facturado de ${presupuestoId} sin factura_id`);
    assert.ok(lista[0].datos?.numero_completo, `Evento facturado de ${presupuestoId} sin numero_completo`);
  }
});
