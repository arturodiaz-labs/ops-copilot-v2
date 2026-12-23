import type { Language } from "./port.ts";

const formats: { pattern: RegExp; path: number; line: number; symbol: number }[] = [
  { pattern: /File "([^"]+)", line (\d+), in (\S+)/g, path: 1, line: 2, symbol: 3 },
  { pattern: /\bat (?:(?:async )?([^\s(]+) \()?((?:file:\/\/)?[^\s():]+\.\w+):(\d+):\d+\)?/g, path: 2, line: 3, symbol: 1 },
  { pattern: /\bat (\S+)\(.*?\) in (.+?):line (\d+)/g, path: 2, line: 3, symbol: 1 },
  { pattern: /(?:^|\s)([\w./-]+\.(?:go|rs|rb|php))[:(](\d+)/g, path: 1, line: 2, symbol: 1 },
];
const foreign = /node_modules|site-packages|dist-packages|node:|\/usr\/|\/go\/pkg\//;

export const generic: Language = {
  name: "generico",
  confidence: "baja",
  frames: (text) => formats
    .flatMap(({ pattern, path, line, symbol }) => [...text.matchAll(pattern)].map((m) => ({ symbol: m[symbol] ?? m[path], path: m[path].replace(/^file:\/\//, "").replace(/^\/(app|usr\/src\/app|src|workspace)\//, ""), line: Number(m[line]) })))
    .filter((f) => !foreign.test(f.path))
    .slice(0, 8),
  config: /^(?!.*(test|node_modules)).*(config|settings|application|appsettings)[^/]*\.(ya?ml|json|toml|properties|ini|py|ts|js)$/i,
  injection: { "errores de sintaxis SQL": "inyección SQL", "errores al leer XML": "XXE", "errores de plantilla": "inyección de plantillas", "errores de deserialización": "deserialización insegura" },
  failures: [
    { type: "máquina virtual", pattern: /out of memory|heap limit|MemoryError|stack overflow|maximum call stack|RecursionError/i, discard_if: "es un solo pod o un solo request muy grande" },
    { type: "red", pattern: /ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ECONNRESET|no such host|connection refused|connection reset|no route to host|name resolution/i, discard_if: "un solo destino falla: es ese destino, no la red" },
    { type: "configuración o credenciales", pattern: /access denied|authentication failed|certificate|permission denied|missing (?:env|config)/i, discard_if: "ya ocurría antes de la ventana" },
    { type: "código", pattern: /TypeError|ReferenceError|KeyError|AttributeError|IndexError|nil pointer|NullReference|panic:/, discard_if: "el error nace de una respuesta vacía o rara de otro servicio que ya fallaba" },
  ],
};
