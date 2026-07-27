import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { planUpdate, applyUpdatePlan } from "../lib/update.js";
import { createFsActions } from "../lib/fs-actions.js";
import { hashContent } from "../lib/manifest.js";

const CLAUDE_CONTENT = "# fake claude";
const CHECKPOINTS_CONTENT = "# fake checkpoints";
const FEATURE_LIST_TEMPLATE_CONTENT = "[]";
const FEATURE_LIST_USER_CONTENT = "[ /* modificado a mano por el usuario */ ]";
const LEADER_TEMPLATE_CONTENT = "# leader v2";
const LEADER_OLD_CONTENT = "# leader v1";
const SKILL_CONTENT = "# fake skill";
const PROGRESS_CONTENT = "# current";

function buildFakeTemplatesDir() {
  const dir = mkdtempSync(join(tmpdir(), "tool-init-update-templates-"));
  writeFileSync(join(dir, "CLAUDE.md"), CLAUDE_CONTENT);
  writeFileSync(join(dir, "CHECKPOINTS.md"), CHECKPOINTS_CONTENT);
  writeFileSync(join(dir, "feature_list.json"), FEATURE_LIST_TEMPLATE_CONTENT);
  writeFileSync(join(dir, "AGENTS.md"), "# AGENTS\n<!-- ESTRUCTURA_CARPETAS -->\n");
  mkdirSync(join(dir, "agents"));
  writeFileSync(join(dir, "agents", "leader.md"), LEADER_TEMPLATE_CONTENT);
  mkdirSync(join(dir, "skills", "fake-skill"), { recursive: true });
  writeFileSync(join(dir, "skills", "fake-skill", "SKILL.md"), SKILL_CONTENT);
  mkdirSync(join(dir, "progress"));
  writeFileSync(join(dir, "progress", "current.md"), PROGRESS_CONTENT);
  return dir;
}

// Arma un cwd + manifest que ejercita las 5 acciones de la tabla de
// decisión al mismo tiempo:
// - CLAUDE.md: no existe en destino -> create
// - progress/current.md: no existe en destino -> create
// - CHECKPOINTS.md: existe, hash coincide con manifest, template sin
//   cambios -> skip-unchanged
// - feature_list.json: existe, hash NO coincide con manifest (usuario lo
//   modificó) -> skip-modified
// - .claude/agents/leader.md: existe, hash coincide con manifest, pero el
//   template cambió -> update
// - .claude/skills/fake-skill/SKILL.md: existe, sin entrada en el
//   manifest -> skip-untracked
function buildScenario() {
  const templatesDir = buildFakeTemplatesDir();
  const cwd = mkdtempSync(join(tmpdir(), "tool-init-update-project-"));

  writeFileSync(join(cwd, "CHECKPOINTS.md"), CHECKPOINTS_CONTENT);
  writeFileSync(join(cwd, "feature_list.json"), FEATURE_LIST_USER_CONTENT);

  mkdirSync(join(cwd, ".claude", "agents"), { recursive: true });
  writeFileSync(join(cwd, ".claude", "agents", "leader.md"), LEADER_OLD_CONTENT);

  mkdirSync(join(cwd, ".claude", "skills", "fake-skill"), { recursive: true });
  writeFileSync(join(cwd, ".claude", "skills", "fake-skill", "SKILL.md"), SKILL_CONTENT);

  const manifest = {
    templateVersion: "1.0.0",
    files: {
      "CHECKPOINTS.md": { hash: hashContent(CHECKPOINTS_CONTENT) },
      "feature_list.json": { hash: hashContent(FEATURE_LIST_TEMPLATE_CONTENT) },
      ".claude/agents/leader.md": { hash: hashContent(LEADER_OLD_CONTENT) },
    },
  };

  return { templatesDir, cwd, manifest };
}

function cleanup(...dirs) {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
}

describe("planUpdate", () => {
  test("ejercita las 5 acciones de la tabla de decisión", () => {
    const { templatesDir, cwd, manifest } = buildScenario();
    const plan = planUpdate({ templatesDir, cwd, manifest });
    const actionByRelPath = Object.fromEntries(plan.map((item) => [item.relPath, item.action]));

    assert.equal(actionByRelPath["CLAUDE.md"], "create");
    assert.equal(actionByRelPath["progress/current.md"], "create");
    assert.equal(actionByRelPath["CHECKPOINTS.md"], "skip-unchanged");
    assert.equal(actionByRelPath["feature_list.json"], "skip-modified");
    assert.equal(actionByRelPath[".claude/agents/leader.md"], "update");
    assert.equal(actionByRelPath[".claude/skills/fake-skill/SKILL.md"], "skip-untracked");

    cleanup(templatesDir, cwd);
  });

  test("no toca el filesystem del proyecto destino (función pura)", () => {
    const { templatesDir, cwd, manifest } = buildScenario();
    const before = readFileSync(join(cwd, "feature_list.json"), "utf-8");
    planUpdate({ templatesDir, cwd, manifest });
    const after = readFileSync(join(cwd, "feature_list.json"), "utf-8");
    assert.equal(before, after);

    cleanup(templatesDir, cwd);
  });
});

describe("applyUpdatePlan — modo dry-run", () => {
  test("no crea ni modifica ningún archivo real", () => {
    const { templatesDir, cwd, manifest } = buildScenario();
    const plan = planUpdate({ templatesDir, cwd, manifest });
    const actions = createFsActions(/* dryRun */ true);

    applyUpdatePlan({ plan, templatesDir, cwd, actions });

    assert.ok(!existsSync(join(cwd, "CLAUDE.md")));
    assert.ok(!existsSync(join(cwd, "progress", "current.md")));
    assert.equal(readFileSync(join(cwd, ".claude", "agents", "leader.md"), "utf-8"), LEADER_OLD_CONTENT);
    assert.equal(readFileSync(join(cwd, "feature_list.json"), "utf-8"), FEATURE_LIST_USER_CONTENT);

    cleanup(templatesDir, cwd);
  });
});

describe("applyUpdatePlan — modo real", () => {
  test("crea los archivos nuevos y actualiza los que cambiaron en el template", () => {
    const { templatesDir, cwd, manifest } = buildScenario();
    const plan = planUpdate({ templatesDir, cwd, manifest });
    const actions = createFsActions(/* dryRun */ false);

    applyUpdatePlan({ plan, templatesDir, cwd, actions });

    assert.equal(readFileSync(join(cwd, "CLAUDE.md"), "utf-8"), CLAUDE_CONTENT);
    assert.equal(readFileSync(join(cwd, "progress", "current.md"), "utf-8"), PROGRESS_CONTENT);
    assert.equal(readFileSync(join(cwd, ".claude", "agents", "leader.md"), "utf-8"), LEADER_TEMPLATE_CONTENT);

    cleanup(templatesDir, cwd);
  });

  test("deja intactos los archivos modificados por el usuario y los sin registro", () => {
    const { templatesDir, cwd, manifest } = buildScenario();
    const plan = planUpdate({ templatesDir, cwd, manifest });
    const actions = createFsActions(false);

    applyUpdatePlan({ plan, templatesDir, cwd, actions });

    assert.equal(readFileSync(join(cwd, "feature_list.json"), "utf-8"), FEATURE_LIST_USER_CONTENT);
    assert.equal(readFileSync(join(cwd, ".claude", "skills", "fake-skill", "SKILL.md"), "utf-8"), SKILL_CONTENT);

    cleanup(templatesDir, cwd);
  });

  test("devuelve el manifest resultante con los hashes nuevos y preserva los que no se tocaron", () => {
    const { templatesDir, cwd, manifest } = buildScenario();
    const plan = planUpdate({ templatesDir, cwd, manifest });
    const actions = createFsActions(false);

    const result = applyUpdatePlan({ plan, templatesDir, cwd, actions });

    assert.equal(result.files["CLAUDE.md"].hash, hashContent(CLAUDE_CONTENT));
    assert.equal(result.files["progress/current.md"].hash, hashContent(PROGRESS_CONTENT));
    assert.equal(result.files[".claude/agents/leader.md"].hash, hashContent(LEADER_TEMPLATE_CONTENT));
    // skip-unchanged y skip-modified preservan el hash que ya tenían.
    assert.equal(result.files["CHECKPOINTS.md"].hash, hashContent(CHECKPOINTS_CONTENT));
    assert.equal(result.files["feature_list.json"].hash, hashContent(FEATURE_LIST_TEMPLATE_CONTENT));
    // skip-untracked nunca tuvo entrada y no se agrega ahora.
    assert.equal(result.files[".claude/skills/fake-skill/SKILL.md"], undefined);

    cleanup(templatesDir, cwd);
  });
});

describe("applyUpdatePlan — plan vacío", () => {
  test("no ejecuta ninguna acción real y el manifest resultante no tiene entradas nuevas", () => {
    const cwd = mkdtempSync(join(tmpdir(), "tool-init-update-empty-"));
    const templatesDir = mkdtempSync(join(tmpdir(), "tool-init-update-empty-templates-"));
    const actions = createFsActions(false);

    const result = applyUpdatePlan({ plan: [], templatesDir, cwd, actions });

    assert.deepEqual(result.files, {});
    cleanup(cwd, templatesDir);
  });
});
