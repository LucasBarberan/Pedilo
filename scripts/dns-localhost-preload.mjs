// Chrome resuelve `*.localhost` solo, pero Node no, y en modo MULTI la tienda consulta la API por el dominio del cliente
// (`http://api.<cliente>.localhost:5000/api`). Lo carga `scripts/dev-multi.mjs` con `node --import`; mapea `*.localhost` a 127.0.0.1.
// Es la misma pieza que usa el Backend en sus pruebas (`src/tests/characterization/support/dns-localhost-preload.mjs`). Solo para local.
import dns from 'node:dns';

const original = dns.lookup;
dns.lookup = function patchedLookup(hostname, options, callback) {
  if (typeof options === 'function') {
    callback = options;
    options = {};
  }
  if (typeof hostname === 'string' && /\.localhost$/i.test(hostname)) {
    const wantsAll = options && options.all;
    return process.nextTick(() => (wantsAll ? callback(null, [{ address: '127.0.0.1', family: 4 }]) : callback(null, '127.0.0.1', 4)));
  }
  return original.call(dns, hostname, options, callback);
};
