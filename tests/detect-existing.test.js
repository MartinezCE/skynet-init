import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { detectExistingStructure } from "../lib/detect-existing.js";
import { buildEstructuraTexto } from "../lib/scaffold.js";

// detectExistingStructure recibe cwd como parámetro, así que la
// probamos contra un directorio temporal real en vez de mockear fs.
describe("detectExistingStructure", () => {
  let tmpDir;

  beforeEach(() => {
    tmpDir = mkdtempSync(join(tmpdir(), "tool-init-test-"));
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  test("detecta carpetas de primer nivel como folders", () => {
    mkdirSync(join(tmpDir, "src"));
    mkdirSync(join(tmpDir, "controllers"));

    const result = detectExistingStructure(tmpDir);

    const paths = result.folders.map((f) => f.path).sort();
    assert.deepEqual(paths, ["controllers", "src"]);
  });

  test("ignora node_modules, .git y otras carpetas técnicas", () => {
    mkdirSync(join(tmpDir, "src"));
    mkdirSync(join(tmpDir, "node_modules"));
    mkdirSync(join(tmpDir, ".git"));
    mkdirSync(join(tmpDir, "dist"));

    const result = detectExistingStructure(tmpDir);

    const paths = result.folders.map((f) => f.path);
    assert.deepEqual(paths, ["src"]);
  });

  test("marca isExisting: true siempre", () => {
    mkdirSync(join(tmpDir, "src"));
    const result = detectExistingStructure(tmpDir);
    assert.equal(result.isExisting, true);
  });

  test("detecta una carpeta 'tests' o 'test' como carpeta de tests", () => {
    mkdirSync(join(tmpDir, "src"));
    mkdirSync(join(tmpDir, "tests"));

    const result = detectExistingStructure(tmpDir);
    assert.equal(result.tests, "tests");
  });

  test("cuando no hay ninguna carpeta de tests reconocible, tests es null", () => {
    mkdirSync(join(tmpDir, "src"));
    const result = detectExistingStructure(tmpDir);
    assert.equal(result.tests, null);
  });

  test("con un directorio vacío, devuelve folders vacío sin fallar", () => {
    const result = detectExistingStructure(tmpDir);
    assert.deepEqual(result.folders, []);
  });

  test("la carpeta de tests detectada no aparece duplicada en folders", () => {
    mkdirSync(join(tmpDir, "src"));
    mkdirSync(join(tmpDir, "tests"));

    const result = detectExistingStructure(tmpDir);

    const paths = result.folders.map((f) => f.path);
    assert.deepEqual(paths, ["src"]);
    assert.equal(result.tests, "tests");
  });

  test("end-to-end: la fila de tests/ aparece exactamente una vez en el texto de buildEstructuraTexto", () => {
    mkdirSync(join(tmpDir, "src"));
    mkdirSync(join(tmpDir, "tests"));

    const structure = detectExistingStructure(tmpDir);
    const texto = buildEstructuraTexto(structure);

    const matches = texto.match(/\| `tests\/` \| Tests \|/g) ?? [];
    assert.equal(matches.length, 1);
  });
});
