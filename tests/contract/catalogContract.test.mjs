/**
 * La copia local del contrato de productos coincide con el manifiesto del Backend (change `contrato-unico-productos`, tarea 1.12).
 * Si falla: `npm run sync:contract` (copia desde ../Backend, o KELTRON_BACKEND_PATH) y volver a correr.
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const COPY_DIR = path.resolve(here, "..", "..", "lib", "contract");
const BACKEND_DIR = process.env.KELTRON_BACKEND_PATH ?? path.resolve(here, "..", "..", "..", "Backend");
const hashOf = (text) => crypto.createHash("sha256").update(text.replace(/\r\n/g, "\n")).digest("hex");
const read = (...parts) => fs.readFileSync(path.join(...parts), "utf8");
const copyManifest = JSON.parse(read(COPY_DIR, "manifest.json"));

test("cada golden copiado coincide con su hash del manifiesto", () => {
  for (const [name, expected] of Object.entries(copyManifest.files)) {
    assert.equal(hashOf(read(COPY_DIR, "golden", name)), expected, `${name}: hay que sincronizar (npm run sync:contract)`);
  }
});

test("no sobran ni faltan golden respecto del manifiesto", () => {
  const onDisk = fs.readdirSync(path.join(COPY_DIR, "golden")).filter((f) => f.endsWith(".json")).sort();
  assert.deepEqual(onDisk, Object.keys(copyManifest.files).sort());
});

test("el archivo de tipos copiado coincide con el manifiesto", () => {
  assert.equal(hashOf(read(COPY_DIR, "catalog.contract.ts")), copyManifest.types?.["catalog.contract.ts"], "hay que sincronizar (npm run sync:contract)");
});

const backendManifestPath = path.join(BACKEND_DIR, "docs", "product-contract", "manifest.json");
test("el manifiesto copiado es el del Backend (si el Backend está disponible)", { skip: !fs.existsSync(backendManifestPath) }, () => {
  const backend = JSON.parse(fs.readFileSync(backendManifestPath, "utf8"));
  assert.deepEqual(backend.files, copyManifest.files, "la copia del contrato de productos está desactualizada: npm run sync:contract");
  assert.deepEqual(backend.types, copyManifest.types, "los tipos del contrato están desactualizados: npm run sync:contract");
});
