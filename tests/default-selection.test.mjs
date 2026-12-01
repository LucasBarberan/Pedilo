// Qué opciones vienen marcadas al abrir un producto o un combo. Correr: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildDefaultSelection } from "../lib/defaultSelection.ts";

const group = (id, isRequired, options) => ({ id, isRequired, options });
const option = (id, isDefault = false) => ({ id, isDefault });
const asObject = (selection) => Object.fromEntries([...selection].map(([g, m]) => [g, Object.fromEntries(m)]));

test("marca las opciones por defecto", () => {
  assert.deepEqual(asObject(buildDefaultSelection([group(1, false, [option(10, true), option(11)])])), { 1: { 10: 1 } });
});

test("una opción obligatoria y única viene marcada aunque no sea la de por defecto", () => {
  assert.deepEqual(asObject(buildDefaultSelection([group(1, true, [option(10)])])), { 1: { 10: 1 } });
});

test("con varias opciones y ninguna por defecto no se marca nada", () => {
  assert.deepEqual(asObject(buildDefaultSelection([group(1, true, [option(10), option(11)])])), {});
});

test("una opción única pero opcional no se marca", () => {
  assert.deepEqual(asObject(buildDefaultSelection([group(1, false, [option(10)])])), {});
});
