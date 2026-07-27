import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scaffoldProject } from "../lib/scaffold.js";
import { createFsActions } from "../lib/fs-actions.js";
import { hashContent } from "../lib/manifest.js";

function buildFakeTemplatesDir() {
  const dir = mkdtempSync(join(tmpdir(), "tool-init-scaffold-manifest-templates-"));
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

describe("scaffoldProject — entradas de manifest", () => {
  test("devuelve manifestFiles con un hash por cada archivo gestionado efectivamente escrito", () => {
    const templatesDir = buildFakeTemplatesDir();
    const cwd = mkdtempSync(join(tmpdir(), "tool-init-scaffold-manifest-project-"));
    const actions = createFsActions(false);

    const { manifestFiles } = scaffoldProject({ templatesDir, cwd, structure: fakeStructure, actions });

    assert.equal(manifestFiles["CLAUDE.md"].hash, hashContent("# fake claude"));
    assert.equal(manifestFiles["CHECKPOINTS.md"].hash, hashContent("# fake checkpoints"));
    assert.equal(manifestFiles["feature_list.json"].hash, hashContent("[]"));
    assert.equal(manifestFiles[".claude/agents/leader.md"].hash, hashContent("# leader"));
    assert.equal(manifestFiles[".claude/skills/fake-skill/SKILL.md"].hash, hashContent("# fake skill"));
    assert.equal(manifestFiles["progress/current.md"].hash, hashContent("# current"));

    // AGENTS.md se genera dinámicamente, queda fuera del manifest.
    assert.equal(manifestFiles["AGENTS.md"], undefined);

    rmSync(templatesDir, { recursive: true, force: true });
    rmSync(cwd, { recursive: true, force: true });
  });

  test("no registra en manifestFiles los archivos salteados por ya existir en destino", () => {
    const templatesDir = buildFakeTemplatesDir();
    const cwd = mkdtempSync(join(tmpdir(), "tool-init-scaffold-manifest-project-"));
    writeFileSync(join(cwd, "CLAUDE.md"), "# ya existía, no tocar");

    const actions = createFsActions(false);
    const { manifestFiles } = scaffoldProject({ templatesDir, cwd, structure: fakeStructure, actions });

    assert.equal(manifestFiles["CLAUDE.md"], undefined);
    assert.equal(manifestFiles["CHECKPOINTS.md"].hash, hashContent("# fake checkpoints"));

    rmSync(templatesDir, { recursive: true, force: true });
    rmSync(cwd, { recursive: true, force: true });
  });

  test("en modo dry-run no escribe ningún archivo real en el proyecto destino", () => {
    const templatesDir = buildFakeTemplatesDir();
    const cwd = mkdtempSync(join(tmpdir(), "tool-init-scaffold-manifest-project-"));
    const actions = createFsActions(true);

    scaffoldProject({ templatesDir, cwd, structure: fakeStructure, actions });

    // El directorio del proyecto debe seguir completamente vacío: el
    // dry-run solo informa qué se registraría, no toca el filesystem.
    const entries = readdirSync(cwd);
    assert.deepEqual(entries, []);

    rmSync(templatesDir, { recursive: true, force: true });
    rmSync(cwd, { recursive: true, force: true });
  });
});
