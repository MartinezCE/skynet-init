import { readdirSync, statSync } from "fs";
import { join } from "path";

const IGNORED_DIRS = new Set([
  "node_modules", ".git", ".claude", "dist", "build", ".next", "coverage", "progress", "specs",
]);

// Recibe cwd explícito en vez de leerlo de una variable global: la
// función queda pura y testeable con cualquier directorio de prueba,
// sin depender de dónde se ejecuta el proceso real.
export function detectExistingStructure(cwd) {
  const topLevel = readdirSync(cwd).filter((name) => {
    const isDir = statSync(join(cwd, name)).isDirectory();
    return isDir && !IGNORED_DIRS.has(name) && !name.startsWith(".");
  });

  const testsGuess = topLevel.find((n) => /^(tests?|__tests__|spec)$/i.test(n)) ?? null;

  const folders = topLevel
    .filter((name) => name !== testsGuess)
    .map((name) => ({
      path: name,
      description: "Carpeta existente del proyecto (detectada automáticamente, no modificada)",
    }));

  return { label: "Proyecto ya iniciado (detectado)", folders, tests: testsGuess, isExisting: true };
}
