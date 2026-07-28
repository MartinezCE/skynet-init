import { readdirSync, statSync, readFileSync } from "fs";
import { join } from "path";
import { hashContent } from "./manifest.js";

// Pura: mismo input siempre produce el mismo output, sin tocar el
// filesystem. Es la más fácil de testear de todo el módulo, por eso
// se exporta explícitamente.
export function buildEstructuraTexto(structure) {
  if (structure.folders.length === 0) {
    return "Sin estructura fija definida — el proyecto no sigue un layout de carpetas predeterminado. Los agentes deben inferir la ubicación apropiada según lo que encuentren en el repo.";
  }

  const filasCarpetas = structure.folders.map((f) => `| \`${f.path}/\` | ${f.description} |`).join("\n");
  const filaTests = structure.tests ? `| \`${structure.tests}/\` | Tests |` : "";

  const nota = structure.isExisting
    ? "\n\n**Nota:** esta estructura fue detectada automáticamente en un proyecto ya existente — skynet-init no creó ni modificó ninguna de estas carpetas."
    : "";

  return [
    `Tipo de proyecto: **${structure.label}**`,
    "",
    "| Carpeta | Contenido |",
    "|---|---|",
    filasCarpetas,
    filaTests,
    "",
    "Los subagentes (`spec-author`, `implementer`, `reviewer`) deben ubicar cada archivo nuevo en la carpeta que le corresponda según esta tabla, salvo indicación explícita en contrario dentro de un `design.md` puntual." + nota,
  ].join("\n");
}

// Copia los archivos de un directorio plano y devuelve, para cada uno
// EFECTIVAMENTE escrito (actions.copyFile devuelve true), su entrada de
// manifest `{ relPath, hash }`. El label ya usa el mismo formato
// "a/b/c" que las claves del manifest, así que se reutiliza tal cual.
function copyDirFlat(actions, srcDir, destDir, labelPrefix) {
  actions.mkdir(destDir);
  const entries = [];
  for (const file of readdirSync(srcDir)) {
    const srcPath = join(srcDir, file);
    const destPath = join(destDir, file);
    const label = `${labelPrefix}/${file}`;
    const written = actions.copyFile(srcPath, destPath, label);
    if (written) {
      entries.push({ relPath: label, hash: hashContent(readFileSync(srcPath, "utf-8")) });
    }
  }
  return entries;
}

function writeRootFiles(actions, templatesDir, cwd) {
  const rootFiles = ["CLAUDE.md", "CHECKPOINTS.md", "feature_list.json"];
  const entries = [];
  for (const file of rootFiles) {
    const srcPath = join(templatesDir, file);
    const written = actions.copyFile(srcPath, join(cwd, file), file);
    if (written) {
      entries.push({ relPath: file, hash: hashContent(readFileSync(srcPath, "utf-8")) });
    }
  }
  return entries;
}

function writeAgentsMd(actions, templatesDir, cwd, structure) {
  const template = readFileSync(join(templatesDir, "AGENTS.md"), "utf-8");
  const content = template.replace("<!-- ESTRUCTURA_CARPETAS -->", buildEstructuraTexto(structure));
  actions.writeFile(join(cwd, "AGENTS.md"), content, "AGENTS.md");
}

function createStructureFolders(actions, cwd, structure) {
  if (structure.isExisting) {
    console.log("   ℹ️  Proyecto existente: se documenta la estructura detectada, no se crea ninguna carpeta nueva.");
    return;
  }
  for (const folder of structure.folders) {
    actions.mkdir(join(cwd, folder.path));
    actions.writeFile(join(cwd, folder.path, ".gitkeep"), "", `${folder.path}/.gitkeep`);
  }
  if (structure.tests) {
    actions.mkdir(join(cwd, structure.tests));
    actions.writeFile(join(cwd, structure.tests, ".gitkeep"), "", `${structure.tests}/.gitkeep`);
  }
}

function copySkills(actions, templatesDir, cwd) {
  const skillsSrcDir = join(templatesDir, "skills");
  const skillsDestDir = join(cwd, ".claude", "skills");
  actions.mkdir(skillsDestDir);
  const entries = [];
  for (const skillName of readdirSync(skillsSrcDir)) {
    const srcSkillDir = join(skillsSrcDir, skillName);
    if (!statSync(srcSkillDir).isDirectory()) continue;
    entries.push(...copyDirFlat(actions, srcSkillDir, join(skillsDestDir, skillName), `.claude/skills/${skillName}`));
  }
  return entries;
}

// Punto de entrada único del módulo. `actions` es la única vía por la
// que esta función toca el filesystem — inyectarla (en vez de importar
// fs directo) es lo que permite que dry-run y ejecución real compartan
// exactamente la misma lógica de orquestación, sin duplicar el if/else
// "¿estamos en preview?" en cada paso.
// Devuelve, además de ejecutar el scaffold, las entradas de manifest
// (`relPath -> { hash }`) de los archivos EFECTIVAMENTE escritos (los
// salteados por ya existir en destino no se registran). AGENTS.md queda
// afuera a propósito (se genera dinámicamente, no es una copia directa
// de template — ver requirements.md de update-mechanism).
export function scaffoldProject({ templatesDir, cwd, structure, actions }) {
  const rootEntries = writeRootFiles(actions, templatesDir, cwd);
  writeAgentsMd(actions, templatesDir, cwd, structure);
  createStructureFolders(actions, cwd, structure);
  const agentsEntries = copyDirFlat(actions, join(templatesDir, "agents"), join(cwd, ".claude", "agents"), ".claude/agents");
  const skillsEntries = copySkills(actions, templatesDir, cwd);
  const progressEntries = copyDirFlat(actions, join(templatesDir, "progress"), join(cwd, "progress"), "progress");
  actions.mkdir(join(cwd, "specs"));

  const manifestFiles = {};
  for (const entry of [...rootEntries, ...agentsEntries, ...skillsEntries, ...progressEntries]) {
    manifestFiles[entry.relPath] = { hash: entry.hash };
  }

  return { manifestFiles };
}
