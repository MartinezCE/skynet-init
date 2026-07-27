import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, readdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scaffoldProject } from "../lib/scaffold.js";
import { createFsActions } from "../lib/fs-actions.js";

// Arma un directorio de templates mínimo, suficiente para que
// scaffoldProject corra sin explotar (no necesitamos los templates
// reales del proyecto para probar el comportamiento del orquestador).
function buildFakeTemplatesDir() {
  const dir = mkdtempSync(join(tmpdir(), "tool-init-templates-"));
  writeFileSync(join(dir, "CLAUDE.md"), "# fake claude");
  writeFileSync(join(dir, "CHECKPOINTS.md"), "# fake checkpoints");
  writeFileSync(join(dir, "feature_list.json"), "[]");
  writeFileSync(join(dir, "AGENTS.md"), "# AGENTS\n<!-- ESTRUCTURA_CARPETAS -->\n");
  mkdirSync(join(dir, "agents"));
  writeFileSync(join(dir, "agents", "leader.md"), "# leader");
  mkdirSync(join(dir, "skills", "fake-skill"), { recursive: true });
  writeFileSync(join(dir, "skills", "fake-skill", "SKILL.md"), "# fake skill");
  mkdirSync(join(dir, "progress"));
  writeFileSync(join(dir, "progress", "current.md"), "# current");
  return dir;
}

const fakeStructure = {
  label: "Backend — Simple",
  folders: [{ path: "src", description: "Código fuente" }],
  tests: "tests",
};

describe("scaffoldProject — modo dry-run", () => {
  test("no crea ningún archivo ni carpeta en el proyecto destino", () => {
    const templatesDir = buildFakeTemplatesDir();
    const cwd = mkdtempSync(join(tmpdir(), "tool-init-project-"));
    const actions = createFsActions(/* dryRun */ true);

    scaffoldProject({ templatesDir, cwd, structure: fakeStructure, actions });

    // El directorio del proyecto debe seguir completamente vacío
    const entries = readdirSync(cwd);
    assert.deepEqual(entries, []);

    rmSync(templatesDir, { recursive: true, force: true });
    rmSync(cwd, { recursive: true, force: true });
  });
});

describe("scaffoldProject — modo real", () => {
  test("crea CLAUDE.md, AGENTS.md, la carpeta src/ y .claude/agents/", () => {
    const templatesDir = buildFakeTemplatesDir();
    const cwd = mkdtempSync(join(tmpdir(), "tool-init-project-"));
    const actions = createFsActions(/* dryRun */ false);

    scaffoldProject({ templatesDir, cwd, structure: fakeStructure, actions });

    assert.ok(existsSync(join(cwd, "CLAUDE.md")));
    assert.ok(existsSync(join(cwd, "AGENTS.md")));
    assert.ok(existsSync(join(cwd, "src")));
    assert.ok(existsSync(join(cwd, "tests")));
    assert.ok(existsSync(join(cwd, ".claude", "agents", "leader.md")));
    assert.ok(existsSync(join(cwd, ".claude", "skills", "fake-skill", "SKILL.md")));

    const agentsMd = readFileSync(join(cwd, "AGENTS.md"), "utf-8");
    assert.match(agentsMd, /Backend — Simple/);

    rmSync(templatesDir, { recursive: true, force: true });
    rmSync(cwd, { recursive: true, force: true });
  });

  test("no sobreescribe CLAUDE.md si ya existe", () => {
    const templatesDir = buildFakeTemplatesDir();
    const cwd = mkdtempSync(join(tmpdir(), "tool-init-project-"));
    writeFileSync(join(cwd, "CLAUDE.md"), "# ya existía, no tocar");

    const actions = createFsActions(false);
    scaffoldProject({ templatesDir, cwd, structure: fakeStructure, actions });

    const content = readFileSync(join(cwd, "CLAUDE.md"), "utf-8");
    assert.equal(content, "# ya existía, no tocar");

    rmSync(templatesDir, { recursive: true, force: true });
    rmSync(cwd, { recursive: true, force: true });
  });
});
