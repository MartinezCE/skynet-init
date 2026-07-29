import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const ROLES = ["leader", "spec-author", "implementer", "reviewer"];

/**
 * Extrae el valor de la clave `model` del frontmatter YAML de un archivo de
 * agente, usando inspección de texto simple (sin parser YAML), tal como
 * indica `requirements.md` en la sección "Fuera de alcance".
 */
function extractModel(filePath) {
  const content = readFileSync(filePath, "utf8");
  const frontmatterMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.ok(frontmatterMatch, `no se encontró frontmatter YAML en ${filePath}`);

  const frontmatter = frontmatterMatch[1];
  const modelMatch = frontmatter.match(/^model:\s*(\S+)\s*$/m);
  return modelMatch ? modelMatch[1].trim() : null;
}

/**
 * @param {string} baseDir - directorio que contiene `.claude/` y `templates/`
 *   (inyectado; en producción es ROOT, en los tests del escenario "clon
 *   limpio" es un directorio temporal de mkdtempSync).
 */
function claudeAgentPath(baseDir, role) {
  return path.join(baseDir, ".claude", "agents", `${role}.md`);
}

/** @param {string} baseDir */
function templateAgentPath(baseDir, role) {
  return path.join(baseDir, "templates", "agents", `${role}.md`);
}

/**
 * @param {string} baseDir
 * @returns {boolean} true si `<baseDir>/.claude/agents/` existe.
 */
function claudeAgentsAvailable(baseDir) {
  return existsSync(path.join(baseDir, ".claude", "agents"));
}

/** Mensaje único usado en todos los t.skip() del grupo B (R5). */
const SKIP_REASON =
  ".claude/agents/ no existe en este working tree: es una copia local generada " +
  "por dogfooding (skynet-init corrido sobre sí mismo) e ignorada por .gitignore, " +
  "no está garantizada en un clon limpio. La fuente versionada de verdad, " +
  "templates/agents/, se verifica igual, sin skipear.";

/**
 * Guarda estándar al inicio de cada test del grupo B.
 * @param {import("node:test").TestContext} t
 * @param {string} baseDir
 * @returns {boolean} true si el test debe abortar (llamador hace `return`).
 */
function skipIfNoClaudeAgents(t, baseDir) {
  if (!claudeAgentsAvailable(baseDir)) {
    t.skip(SKIP_REASON);
    return true;
  }
  return false;
}

const FRONTMATTER_MODEL = {
  leader: "sonnet",
  "spec-author": "opus",
  implementer: "sonnet",
  reviewer: "opus",
};

// ---------------------------------------------------------------------------
// Grupo A — incondicional (fuente versionada, nunca se skipea)
// ---------------------------------------------------------------------------

describe("frontmatter model — templates/agents (R2)", () => {
  for (const role of ROLES) {
    test(`templates/agents/${role}.md tiene una línea 'model: <valor>' no vacía`, () => {
      const model = extractModel(templateAgentPath(ROOT, role));
      assert.ok(model, `se esperaba un valor de 'model' no vacío en templates/agents/${role}.md`);
    });
  }
});

describe("diferenciación de modelo por rol — templates/agents (R3)", () => {
  test("spec-author y reviewer usan 'opus' en templates/agents", () => {
    for (const role of ["spec-author", "reviewer"]) {
      assert.equal(
        extractModel(templateAgentPath(ROOT, role)),
        "opus",
        `templates/agents/${role}.md debería usar opus`
      );
    }
  });

  test("leader e implementer usan 'sonnet' en templates/agents", () => {
    for (const role of ["leader", "implementer"]) {
      assert.equal(
        extractModel(templateAgentPath(ROOT, role)),
        "sonnet",
        `templates/agents/${role}.md debería usar sonnet`
      );
    }
  });
});

// ---------------------------------------------------------------------------
// Grupo B — condicional (copia local de dogfooding, skipeable)
// ---------------------------------------------------------------------------

describe("frontmatter model — .claude/agents (R4a)", () => {
  for (const role of ROLES) {
    test(`.claude/agents/${role}.md tiene una línea 'model: <valor>' no vacía`, (t) => {
      if (skipIfNoClaudeAgents(t, ROOT)) return;
      const model = extractModel(claudeAgentPath(ROOT, role));
      assert.ok(model, `se esperaba un valor de 'model' no vacío en ${role}`);
    });
  }
});

describe("consistencia .claude/agents vs templates/agents (R4b)", () => {
  for (const role of ROLES) {
    test(`templates/agents/${role}.md tiene 'model' idéntico a .claude/agents/${role}.md`, (t) => {
      if (skipIfNoClaudeAgents(t, ROOT)) return;
      const templateModel = extractModel(templateAgentPath(ROOT, role));
      const claudeModel = extractModel(claudeAgentPath(ROOT, role));

      assert.equal(
        templateModel,
        claudeModel,
        `el valor de 'model' de templates/agents/${role}.md (${templateModel}) debe ser idéntico al de .claude/agents/${role}.md (${claudeModel})`
      );
    });
  }
});

describe("diferenciación de modelo por rol — .claude/agents (R4c)", () => {
  test("spec-author y reviewer usan 'opus' en .claude/agents", (t) => {
    if (skipIfNoClaudeAgents(t, ROOT)) return;
    for (const role of ["spec-author", "reviewer"]) {
      assert.equal(extractModel(claudeAgentPath(ROOT, role)), "opus", `.claude/agents/${role}.md debería usar opus`);
    }
  });

  test("leader e implementer usan 'sonnet' en .claude/agents", (t) => {
    if (skipIfNoClaudeAgents(t, ROOT)) return;
    for (const role of ["leader", "implementer"]) {
      assert.equal(
        extractModel(claudeAgentPath(ROOT, role)),
        "sonnet",
        `.claude/agents/${role}.md debería usar sonnet`
      );
    }
  });
});

// ---------------------------------------------------------------------------
// Fixture temporal — simulación de clon limpio (R1, R7, R9-b)
// ---------------------------------------------------------------------------

describe("simulación de clon limpio (fixture temporal, R1/R7/R9)", () => {
  let tmpDir;

  before(() => {
    tmpDir = mkdtempSync(join(tmpdir(), "skynet-agent-models-"));
    const agentsDir = join(tmpDir, "templates", "agents");
    mkdirSync(agentsDir, { recursive: true });
    for (const role of ROLES) {
      writeFileSync(
        join(agentsDir, `${role}.md`),
        `---\nname: ${role}\nmodel: ${FRONTMATTER_MODEL[role]}\n---\n`,
        "utf8"
      );
    }
    // Deliberadamente NO se crea <tmpDir>/.claude/agents/.
  });

  after(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  test("claudeAgentsAvailable(tmpDir) es false y skipIfNoClaudeAgents deja el test en skipped sin excepción", (t) => {
    assert.equal(claudeAgentsAvailable(tmpDir), false);
    const aborted = skipIfNoClaudeAgents(t, tmpDir);
    assert.equal(aborted, true);
    return;
  });

  for (const role of ROLES) {
    test(`extractModel(templateAgentPath(tmpDir, "${role}")) funciona sin .claude/ presente`, () => {
      const model = extractModel(templateAgentPath(tmpDir, role));
      assert.equal(model, FRONTMATTER_MODEL[role]);
    });
  }
});

describe("simulación de clon limpio — verificación negativa de R7 (templates/agents roto)", () => {
  let tmpDir;

  before(() => {
    tmpDir = mkdtempSync(join(tmpdir(), "skynet-agent-models-broken-"));
    const agentsDir = join(tmpDir, "templates", "agents");
    mkdirSync(agentsDir, { recursive: true });
    // reviewer.md se escribe sin frontmatter válido (falta el bloque ---...---).
    writeFileSync(join(agentsDir, "reviewer.md"), "# reviewer sin frontmatter\n", "utf8");
    // Deliberadamente NO se crea <tmpDir>/.claude/agents/.
  });

  after(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  test("la ausencia de .claude/agents/ no absorbe un templates/agents/reviewer.md sin frontmatter válido", () => {
    assert.equal(claudeAgentsAvailable(tmpDir), false);
    assert.throws(() => extractModel(templateAgentPath(tmpDir, "reviewer")), /no se encontró frontmatter YAML/);
  });
});
