import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const rootDir = path.dirname(fileURLToPath(new URL("../package.json", import.meta.url)));

const pkg = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8")
);

function runPackDryRunJson() {
  const out = execSync("npm pack --dry-run --json", { encoding: "utf8" });
  const parsed = JSON.parse(out);
  assert.ok(Array.isArray(parsed), "npm pack --dry-run --json debe devolver un array");
  assert.ok(parsed.length === 1, "se espera un único resultado de npm pack");
  assert.ok(Array.isArray(parsed[0].files), "el resultado debe tener un array 'files'");
  return parsed[0];
}

describe("npm pack --dry-run", () => {
  const result = runPackDryRunJson();
  const files = result.files.map((f) => f.path);

  test("solo incluye bin/, lib/, templates/ y metadatos estándar (R1)", () => {
    for (const f of files) {
      assert.ok(
        /^(bin|lib|templates)\//.test(f) || f === "package.json" || f === "README.md",
        `archivo inesperado en el tarball: ${f}`
      );
    }
  });

  test("excluye tests/, specs/, progress/, .claude/, feature_list.json, CHECKPOINTS.md (R2)", () => {
    const forbidden = [
      "tests/",
      "specs/",
      "progress/",
      ".claude/",
      "feature_list.json",
      "CHECKPOINTS.md",
    ];
    for (const f of files) {
      assert.ok(
        !forbidden.some((p) => f === p || f.startsWith(p)),
        `archivo prohibido encontrado en el tarball: ${f}`
      );
    }
  });
});

describe("package.json — campos de publicación", () => {
  test("repository.type/url (R4)", () => {
    assert.equal(pkg.repository?.type, "git");
    assert.ok(
      typeof pkg.repository?.url === "string" && pkg.repository.url.length > 0,
      "repository.url debe ser un string no vacío"
    );
  });

  test("main apunta a un archivo existente, si existe (R5)", () => {
    if (pkg.main) {
      assert.ok(
        existsSync(new URL(`../${pkg.main}`, import.meta.url)),
        `package.json.main ("${pkg.main}") debe apuntar a un archivo existente`
      );
    }
  });

  test("engines.node presente con forma de rango semver (R6)", () => {
    assert.ok(
      typeof pkg.engines?.node === "string" && pkg.engines.node.length > 0,
      "engines.node debe ser un string no vacío"
    );
    assert.match(pkg.engines.node, /\d+(\.\d+)?(\.\d+)?/, "engines.node debe contener un número de versión");
  });
});

describe("README.md (R7)", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

  for (const needle of ["npm install -g", "npx", "npm version", "npm publish"]) {
    test(`menciona "${needle}"`, () => {
      assert.ok(readme.includes(needle), `README.md debe incluir "${needle}"`);
    });
  }
});

describe("npm pack --dry-run sin warnings (R8)", () => {
  test("stdout no contiene 'warn'", () => {
    const out = execSync("npm pack --dry-run", { encoding: "utf8" });
    assert.ok(!/warn/i.test(out), "la salida de npm pack --dry-run no debe contener warnings");
  });
});

describe("imports relativos dentro del subconjunto publicado (R3)", () => {
  const libDir = path.join(rootDir, "lib");
  const libFiles = readdirSync(libDir)
    .filter((f) => f.endsWith(".js"))
    .map((f) => `lib/${f}`);
  const filesToCheck = ["bin/init.js", ...libFiles];

  // Publicado = bin/, lib/, templates/. Un import relativo que "suba"
  // (empiece con "../") fuera de esas carpetas no resolvería en el
  // paquete instalado.
  const importRegex = /(?:import\s[^'"]*from\s|import\()\s*["']([^"']+)["']/g;

  for (const relFile of filesToCheck) {
    test(`${relFile}: los imports relativos no salen de bin/lib/templates`, () => {
      const abs = path.join(rootDir, relFile);
      const content = readFileSync(abs, "utf8");
      const fileDir = path.dirname(abs);
      let match;
      while ((match = importRegex.exec(content)) !== null) {
        const spec = match[1];
        if (!spec.startsWith(".")) continue; // paquete de node_modules, no aplica
        const resolved = path.resolve(fileDir, spec);
        const relFromRoot = path.relative(rootDir, resolved).split(path.sep).join("/");
        assert.ok(
          /^(bin|lib|templates)\//.test(relFromRoot) || relFromRoot.startsWith("lib/") || relFromRoot.startsWith("bin/"),
          `import "${spec}" en ${relFile} resuelve fuera del subconjunto publicado (${relFromRoot})`
        );
      }
    });
  }
});
