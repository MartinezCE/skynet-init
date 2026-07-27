import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

// Ruta relativa (a `cwd`) donde vive el manifest de un proyecto ya
// scaffoldeado por tool-init. Se centraliza acá para que `scaffold.js`,
// `update.js` y `bin/init.js` no hardcodeen el string en varios lugares.
export const MANIFEST_RELATIVE_PATH = join(".tool-init", "manifest.json");

// Versión por defecto que se registra en un manifest nuevo cuando no hay
// una previa de la que partir (primer scaffold de un proyecto).
export const DEFAULT_TEMPLATE_VERSION = "1.0.0";

// sha256 hex del contenido tal cual quedó escrito en destino (no del
// template en sí) — ver design.md, sección "Mecanismo de detección".
export function hashContent(content) {
  return createHash("sha256").update(content).digest("hex");
}

// Nunca lanza: un manifest ausente o corrupto se trata igual (`null`),
// es responsabilidad de quien llama decidir qué hacer con eso (R6).
export function loadManifest(cwd) {
  const manifestPath = join(cwd, MANIFEST_RELATIVE_PATH);
  if (!existsSync(manifestPath)) return null;

  try {
    const raw = readFileSync(manifestPath, "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveManifest(cwd, manifest) {
  const manifestPath = join(cwd, MANIFEST_RELATIVE_PATH);
  mkdirSync(dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
}
