import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { listManagedFiles } from "../lib/managed-files.js";

function buildFakeTemplatesDir() {
  const dir = mkdtempSync(join(tmpdir(), "tool-init-managed-files-"));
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

describe("listManagedFiles", () => {
  test("excluye explícitamente AGENTS.md", () => {
    const templatesDir = buildFakeTemplatesDir();
    const files = listManagedFiles(templatesDir);
    const relPaths = files.map((f) => f.relPath);

    assert.ok(!relPaths.includes("AGENTS.md"));

    rmSync(templatesDir, { recursive: true, force: true });
  });

  test("incluye archivos de raíz, agents, skills/** y progress", () => {
    const templatesDir = buildFakeTemplatesDir();
    const files = listManagedFiles(templatesDir);
    const relPaths = files.map((f) => f.relPath);

    assert.ok(relPaths.includes("CLAUDE.md"));
    assert.ok(relPaths.includes("CHECKPOINTS.md"));
    assert.ok(relPaths.includes("feature_list.json"));
    assert.ok(relPaths.includes(".claude/agents/leader.md"));
    assert.ok(relPaths.includes(".claude/skills/fake-skill/SKILL.md"));
    assert.ok(relPaths.includes("progress/current.md"));

    rmSync(templatesDir, { recursive: true, force: true });
  });

  test("no incluye nada de specs/", () => {
    const templatesDir = buildFakeTemplatesDir();
    const files = listManagedFiles(templatesDir);
    const relPaths = files.map((f) => f.relPath);

    assert.ok(!relPaths.some((p) => p.startsWith("specs/")));

    rmSync(templatesDir, { recursive: true, force: true });
  });

  test("cada entrada tiene srcPath apuntando a un archivo real dentro de templatesDir", () => {
    const templatesDir = buildFakeTemplatesDir();
    const files = listManagedFiles(templatesDir);

    for (const { srcPath } of files) {
      assert.ok(srcPath.startsWith(templatesDir));
    }

    rmSync(templatesDir, { recursive: true, force: true });
  });
});
