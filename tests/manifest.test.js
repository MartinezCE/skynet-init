import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hashContent, loadManifest, saveManifest, MANIFEST_RELATIVE_PATH } from "../lib/manifest.js";

describe("hashContent", () => {
  test("devuelve un sha256 hex determinístico para el mismo contenido", () => {
    const a = hashContent("hola mundo");
    const b = hashContent("hola mundo");
    assert.equal(a, b);
    assert.match(a, /^[0-9a-f]{64}$/);
  });

  test("devuelve hashes distintos para contenido distinto", () => {
    assert.notEqual(hashContent("a"), hashContent("b"));
  });
});

describe("loadManifest", () => {
  test("devuelve null si el manifest no existe", () => {
    const cwd = mkdtempSync(join(tmpdir(), "tool-init-manifest-"));
    assert.equal(loadManifest(cwd), null);
    rmSync(cwd, { recursive: true, force: true });
  });

  test("devuelve null si el manifest tiene JSON inválido (no lanza)", () => {
    const cwd = mkdtempSync(join(tmpdir(), "tool-init-manifest-"));
    mkdirSync(join(cwd, ".tool-init"), { recursive: true });
    writeFileSync(join(cwd, MANIFEST_RELATIVE_PATH), "{ esto no es json valido");
    assert.equal(loadManifest(cwd), null);
    rmSync(cwd, { recursive: true, force: true });
  });

  test("devuelve el objeto parseado si el manifest es válido", () => {
    const cwd = mkdtempSync(join(tmpdir(), "tool-init-manifest-"));
    mkdirSync(join(cwd, ".tool-init"), { recursive: true });
    const manifest = { templateVersion: "1.0.0", files: { "CLAUDE.md": { hash: "abc" } } };
    writeFileSync(join(cwd, MANIFEST_RELATIVE_PATH), JSON.stringify(manifest));
    assert.deepEqual(loadManifest(cwd), manifest);
    rmSync(cwd, { recursive: true, force: true });
  });
});

describe("saveManifest", () => {
  test("crea .tool-init/ si hace falta y escribe el manifest formateado", () => {
    const cwd = mkdtempSync(join(tmpdir(), "tool-init-manifest-"));
    const manifest = { templateVersion: "1.0.0", files: { "CLAUDE.md": { hash: "abc" } } };
    saveManifest(cwd, manifest);

    assert.ok(existsSync(join(cwd, MANIFEST_RELATIVE_PATH)));
    const written = JSON.parse(readFileSync(join(cwd, MANIFEST_RELATIVE_PATH), "utf-8"));
    assert.deepEqual(written, manifest);

    rmSync(cwd, { recursive: true, force: true });
  });

  test("un manifest guardado puede volver a leerse con loadManifest", () => {
    const cwd = mkdtempSync(join(tmpdir(), "tool-init-manifest-"));
    const manifest = { templateVersion: "1.0.0", files: {} };
    saveManifest(cwd, manifest);
    assert.deepEqual(loadManifest(cwd), manifest);
    rmSync(cwd, { recursive: true, force: true });
  });
});
