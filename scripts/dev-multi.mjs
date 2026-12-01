#!/usr/bin/env node
/**
 * Levanta la tienda en modo MULTI para probar en local, con `.env.multi` en vez de editar `.env.local` (change `infra-multi-tenant`).
 * Uso:  npm run dev:multi      (es el par de `npm run dev:multi` del Backend y del POS)
 *
 * No modifica ningún archivo. Lo que hace:
 *  - pone en el entorno las variables de `.env.multi` (Next no pisa con sus archivos `.env*` lo que ya está definido);
 *  - DEFINE EN VACÍO cada `NEXT_PUBLIC_*` de los `.env*` de desarrollo que `.env.multi` no fije: en `multi` la marca y las direcciones de cada
 *    cliente las entrega el Backend según el dominio. Solo se leen sus NOMBRES;
 *  - hace que Node resuelva `*.localhost` (ver `dns-localhost-preload.mjs`).
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const multiFile = path.join(root, '.env.multi');

if (!existsSync(multiFile)) {
  console.error('Falta .env.multi. Copiá .env.multi.example a .env.multi y completalo.');
  process.exit(2);
}

const entries = (file) =>
  existsSync(file)
    ? readFileSync(file, 'utf8')
        .split(/\r?\n/)
        .map((line) => /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line))
        .filter(Boolean)
        .map(([, name, value]) => [name, value.replace(/^(['"])(.*)\1$/, '$2')])
    : [];

const env = { ...process.env };
// Como en el Backend: lo que ya está definido en la terminal gana sobre el archivo.
for (const [name, value] of entries(multiFile)) if (env[name] === undefined) env[name] = value;
for (const file of ['.env', '.env.local', '.env.development', '.env.development.local']) {
  for (const [name] of entries(path.join(root, file))) if (name.startsWith('NEXT_PUBLIC_') && env[name] === undefined) env[name] = '';
}

const missing = ['BACKEND_INTERNAL_URL', 'INTERNAL_API_KEY'].filter((name) => !env[name]);
if (env.TENANCY_MODE !== 'multi') missing.unshift('TENANCY_MODE=multi');
if (missing.length) {
  console.error(`A .env.multi le faltan: ${missing.join(', ')}`);
  process.exit(2);
}

const preload = pathToFileURL(path.join(here, 'dns-localhost-preload.mjs')).href;
env.NODE_OPTIONS = [env.NODE_OPTIONS, `--import ${preload}`].filter(Boolean).join(' ');

console.log('[dev:multi] Tienda en modo MULTI con .env.multi. Se entra por el dominio de cada cliente: http://<cliente>.localhost:3001');
const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
const child = spawn(process.execPath, [next, 'dev', '-p', '3001', ...process.argv.slice(2)], { cwd: root, env, stdio: 'inherit' });
child.on('exit', (code) => process.exit(code ?? 0));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
