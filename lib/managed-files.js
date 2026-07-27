import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Archivos de raíz gestionados por tool-init. Deliberadamente NO incluye
// AGENTS.md (se genera dinámicamente combinando template + estructura
// detectada — ver requirements.md, "Fuera de alcance").
const ROOT_FILES = ["CLAUDE.md", "CHECKPOINTS.md", "feature_list.json"];

function toPosixRelPath(...parts) {
  return parts.join("/");
}

// Pura: enumera, con la misma cobertura de rutas que ya recorre
// `scaffoldProject`, cada archivo gestionado como `{ relPath, srcPath }`.
// `relPath` usa siempre separador "/" (coincide con las claves del
// manifest, independiente del SO). `srcPath` es la ruta real (nativa del
// SO) al archivo dentro de `templatesDir`, lista para leer/copiar.
export function listManagedFiles(templatesDir) {
  const files = [];

  for (const file of ROOT_FILES) {
    files.push({ relPath: file, srcPath: join(templatesDir, file) });
  }

  const agentsDir = join(templatesDir, "agents");
  for (const file of readdirSync(agentsDir)) {
    files.push({
      relPath: toPosixRelPath(".claude", "agents", file),
      srcPath: join(agentsDir, file),
    });
  }

  const skillsDir = join(templatesDir, "skills");
  for (const skillName of readdirSync(skillsDir)) {
    const srcSkillDir = join(skillsDir, skillName);
    if (!statSync(srcSkillDir).isDirectory()) continue;
    for (const file of readdirSync(srcSkillDir)) {
      files.push({
        relPath: toPosixRelPath(".claude", "skills", skillName, file),
        srcPath: join(srcSkillDir, file),
      });
    }
  }

  const progressDir = join(templatesDir, "progress");
  for (const file of readdirSync(progressDir)) {
    files.push({
      relPath: toPosixRelPath("progress", file),
      srcPath: join(progressDir, file),
    });
  }

  return files;
}
