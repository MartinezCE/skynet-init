#!/usr/bin/env node
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import { printBanner } from "../lib/banner.js";
import { promptStructure } from "../lib/menu.js";
import { scaffoldProject } from "../lib/scaffold.js";
import { createFsActions } from "../lib/fs-actions.js";
import { loadManifest, saveManifest, DEFAULT_TEMPLATE_VERSION } from "../lib/manifest.js";
import { planUpdate, applyUpdatePlan } from "../lib/update.js";
import { BOLD, RESET, DIM, BRIGHT_CYAN } from "../lib/colors.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const templatesDir = join(__dirname, "..", "templates");
const cwd = process.cwd();

const isUpdate = process.argv[2] === "update";
const dryRun = process.argv.includes("--dry-run") || process.argv.includes("-n");

async function runScaffold() {
  printBanner();

  if (dryRun) {
    console.log(`${BRIGHT_CYAN}${BOLD}   MODO PREVIEW (--dry-run): no se va a crear ni modificar nada.${RESET}\n`);
  }

  const structure = await promptStructure(cwd);
  console.log("");

  const actions = createFsActions(dryRun);
  const { manifestFiles } = scaffoldProject({ templatesDir, cwd, structure, actions });

  if (dryRun) {
    console.log(`\n${DIM}Esto fue un preview — no se creó ni modificó nada. Corré sin --dry-run para aplicarlo de verdad.${RESET}\n`);
  } else {
    saveManifest(cwd, { templateVersion: DEFAULT_TEMPLATE_VERSION, files: manifestFiles });
    console.log(`\n${BOLD}Listo.${RESET} Revisá AGENTS.md para confirmar la estructura, y CLAUDE.md / .claude/ para ajustar al proyecto.\n`);
  }
}

function runUpdate() {
  printBanner();

  const manifest = loadManifest(cwd);
  if (!manifest) {
    console.log(
      `⚠️  Este proyecto no tiene .tool-init/manifest.json — probablemente fue\n` +
        `inicializado con una versión de skynet-init anterior a "update". No se\n` +
        `modificó nada. Para habilitar "update", pedile a un humano que revise\n` +
        `manualmente los archivos y cree el manifest, o re-scaffoldee.`
    );
    return;
  }

  if (dryRun) {
    console.log(`${BRIGHT_CYAN}${BOLD}   MODO PREVIEW (--dry-run): no se va a crear ni modificar nada.${RESET}\n`);
  }

  const plan = planUpdate({ templatesDir, cwd, manifest });

  if (dryRun) {
    for (const item of plan) {
      console.log(`   [preview] ${item.relPath}: ${item.action} (${item.reason})`);
    }
    console.log(`\n${DIM}Esto fue un preview — no se creó ni modificó nada. Corré sin --dry-run para aplicarlo de verdad.${RESET}\n`);
    return;
  }

  const actions = createFsActions(false);
  const updatedManifest = applyUpdatePlan({ plan, templatesDir, cwd, actions });

  const hasChanges = plan.some((item) => item.action === "create" || item.action === "update");
  if (!hasChanges) {
    console.log(`\n${BOLD}Listo.${RESET} Todo actualizado — no había nada nuevo que aplicar.\n`);
    return;
  }

  saveManifest(cwd, updatedManifest);
  console.log(`\n${BOLD}Listo.${RESET} El proyecto quedó actualizado.\n`);
}

async function main() {
  if (isUpdate) {
    runUpdate();
  } else {
    await runScaffold();
  }
}

main();
