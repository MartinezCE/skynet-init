import { existsSync, readFileSync } from "node:fs";
import { dirname, join, sep } from "node:path";

import { listManagedFiles } from "./managed-files.js";
import { hashContent, DEFAULT_TEMPLATE_VERSION } from "./manifest.js";

// Las claves del manifest y de `listManagedFiles` usan siempre "/" como
// separador (ver managed-files.js) — para tocar el filesystem hace falta
// convertirlas a la ruta nativa del SO.
function toNativePath(relPath) {
  return relPath.split("/").join(sep);
}

// Pura: no toca el filesystem más allá de leer contenido para hashear
// (mismo espíritu que buildEstructuraTexto). Aplica la tabla de decisión
// de design.md: create / update / skip-unchanged / skip-modified /
// skip-untracked. Cada item del plan lleva también `srcPath` y
// `manifestHash` (el hash previamente registrado, si lo había) para que
// `applyUpdatePlan` pueda reconstruir el manifest resultante sin volver
// a tocar el filesystem ni requerir el manifest de entrada de nuevo.
export function planUpdate({ templatesDir, cwd, manifest }) {
  const managedFiles = listManagedFiles(templatesDir);
  const manifestFiles = manifest?.files ?? {};
  const templateVersion = manifest?.templateVersion ?? DEFAULT_TEMPLATE_VERSION;
  const plan = [];

  for (const { relPath, srcPath } of managedFiles) {
    const destPath = join(cwd, toNativePath(relPath));

    if (!existsSync(destPath)) {
      plan.push({ relPath, srcPath, action: "create", reason: "no existe en el destino", templateVersion });
      continue;
    }

    const manifestEntry = manifestFiles[relPath];
    if (!manifestEntry) {
      plan.push({
        relPath,
        srcPath,
        action: "skip-untracked",
        reason: "existe en el destino pero no tiene registro en el manifest, no se toca",
        templateVersion,
      });
      continue;
    }

    const destHash = hashContent(readFileSync(destPath, "utf-8"));
    if (destHash !== manifestEntry.hash) {
      plan.push({
        relPath,
        srcPath,
        action: "skip-modified",
        reason: "modificado por el usuario desde el último scaffold/update, no se toca",
        manifestHash: manifestEntry.hash,
        templateVersion,
      });
      continue;
    }

    const templateHash = hashContent(readFileSync(srcPath, "utf-8"));
    if (templateHash === manifestEntry.hash) {
      plan.push({
        relPath,
        srcPath,
        action: "skip-unchanged",
        reason: "sin cambios respecto al template",
        manifestHash: manifestEntry.hash,
        templateVersion,
      });
    } else {
      plan.push({
        relPath,
        srcPath,
        action: "update",
        reason: "el template cambió, el destino no fue modificado",
        manifestHash: manifestEntry.hash,
        templateVersion,
      });
    }
  }

  return plan;
}

// Ejecuta las acciones `create`/`update` del plan vía `actions`, imprime
// un resumen por archivo, y devuelve el manifest resultante (mismas
// entradas que el manifest de entrada, salvo las de `create`/`update`,
// con hash nuevo). Los archivos `skip-untracked` no se agregan al
// manifest (nunca tuvieron registro); `skip-modified`/`skip-unchanged`
// conservan el hash que ya tenían registrado.
export function applyUpdatePlan({ plan, templatesDir, cwd, actions }) {
  const resultFiles = {};
  let templateVersion = DEFAULT_TEMPLATE_VERSION;

  for (const item of plan) {
    templateVersion = item.templateVersion ?? templateVersion;
    const destPath = join(cwd, toNativePath(item.relPath));

    if (item.action === "create") {
      actions.mkdir(dirname(destPath));
      const written = actions.copyFile(item.srcPath, destPath, item.relPath);
      if (written) {
        resultFiles[item.relPath] = { hash: hashContent(readFileSync(item.srcPath, "utf-8")) };
      }
      continue;
    }

    if (item.action === "update") {
      const content = readFileSync(item.srcPath, "utf-8");
      actions.overwriteFile(destPath, content, item.relPath);
      resultFiles[item.relPath] = { hash: hashContent(content) };
      continue;
    }

    if (item.action === "skip-modified") {
      console.log(`⚠️  ${item.relPath} fue modificado por el usuario, no se toca`);
      resultFiles[item.relPath] = { hash: item.manifestHash };
      continue;
    }

    if (item.action === "skip-untracked") {
      console.log(`⚠️  ${item.relPath} no tiene registro en el manifest, no se toca`);
      continue;
    }

    // skip-unchanged: nada que reportar como acción, ya está al día.
    console.log(`   ${item.relPath} ya está al día`);
    resultFiles[item.relPath] = { hash: item.manifestHash };
  }

  return { templateVersion, files: resultFiles };
}
