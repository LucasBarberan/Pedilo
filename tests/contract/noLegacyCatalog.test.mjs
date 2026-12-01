/**
 * Estructura (change `contrato-unico-productos`, tarea 3.19): la tienda lee productos, combos y categorías SOLO con el contrato único, sin adaptar.
 * Falla si reaparece una función de normalización de catálogo, una ruta de lectura anterior o un nombre de campo de la forma vieja.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "contract" ? [] : sourceFiles(full); // `lib/contract/` es la copia verificada del Backend
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

const files = ["app", "components", "lib"].flatMap((dir) => sourceFiles(path.join(ROOT, dir)));

const FORBIDDEN = [
  ["normalizador de catálogo", /function\s+normalize\w*(Product|Combo|Categor|Subcategor|Modifier|Slot)\w*\s*\(/],
  ["ruta de lectura anterior", /\/(product-skus|subcategories)\?|\/pos\/(search|scan|style)/],
  ["ruta retirada del Backend", /\$\{base\}\/(product-templates|product-skus|combo|products|pos)\b|['"`]\/api\/(proxy\/)?(product-templates|product-skus|combo|products|pos)\b/],
  ["nombres de campo de la forma vieja", /\b(precio_extra|activatesPromo|modifierGroupRules|modifierOverrides)\b/],
];

test("hay archivos para revisar", () => {
  assert.ok(files.length > 20);
});

for (const [name, pattern] of FORBIDDEN) {
  test(`sin ${name}`, () => {
    const offenders = files.filter((file) => pattern.test(fs.readFileSync(file, "utf8"))).map((file) => path.relative(ROOT, file).replace(/\\/g, "/"));
    assert.deepEqual(offenders, []);
  });
}

test("el catálogo se pide con scope=pos (la forma del contrato)", () => {
  for (const file of ["lib/api/products.ts", "lib/api/combos.ts"]) {
    const source = fs.readFileSync(path.join(ROOT, file), "utf8");
    assert.ok(/scope[=:]\s*"?pos/.test(source), `${file} no pide scope=pos`);
  }
});
