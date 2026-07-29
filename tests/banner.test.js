import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { printBanner } from "../lib/banner.js";
import { RESET, BOLD, DIM, CYAN, BRIGHT_CYAN, WHITE } from "../lib/colors.js";

const ANSI_CODE_RE = /\x1b\[[0-9;]*m/g;

function capturePrintBanner() {
  const lines = [];
  const originalLog = console.log;
  console.log = (...args) => {
    lines.push(args.join(" "));
  };

  try {
    printBanner();
  } finally {
    console.log = originalLog;
  }

  return lines;
}

describe("printBanner", () => {
  test("(6.a) solo usa códigos de color pertenecientes a {RESET, BOLD, DIM, CYAN, BRIGHT_CYAN, WHITE} (R3, R8)", () => {
    const lines = capturePrintBanner();
    const output = lines.join("\n");

    const allowed = new Set([RESET, BOLD, DIM, CYAN, BRIGHT_CYAN, WHITE]);
    const codes = output.match(ANSI_CODE_RE) || [];

    assert.ok(codes.length > 0, "se esperaba al menos un código de color en la salida");
    for (const code of codes) {
      assert.ok(
        allowed.has(code),
        `código de color no permitido encontrado: ${JSON.stringify(code)}`
      );
    }
  });

  test("(6.b) incluye 'SKYNET' coloreado en WHITE antes del próximo RESET (R4, R8)", () => {
    const lines = capturePrintBanner();
    const output = lines.join("\n");

    assert.match(output, /SKYNET/);

    const skynetLine = lines.find((line) => line.includes("SKYNET"));
    assert.ok(skynetLine, "no se encontró ninguna línea con 'SKYNET'");

    const whiteIndex = skynetLine.indexOf(WHITE);
    const skynetIndex = skynetLine.indexOf("SKYNET");
    const resetIndexAfterSkynet = skynetLine.indexOf(RESET, skynetIndex);

    assert.ok(whiteIndex !== -1, "no se encontró el código WHITE en la línea de SKYNET");
    assert.ok(
      whiteIndex < skynetIndex,
      "el código WHITE debe preceder al texto SKYNET"
    );
    assert.ok(
      resetIndexAfterSkynet !== -1 && whiteIndex < resetIndexAfterSkynet,
      "el código WHITE debe aparecer antes del próximo RESET posterior a SKYNET"
    );
  });

  test("(6.c) mantiene el texto exacto del tagline existente (R5)", () => {
    const lines = capturePrintBanner();
    const output = lines.join("\n");

    assert.match(output, /orquestación de agentes de IA, sin fricción/i);
  });

  test("(6.d) imprime entre 15 y 30 líneas en total (R2, R8)", () => {
    const lines = capturePrintBanner();

    assert.ok(
      lines.length >= 15 && lines.length <= 30,
      `se esperaban entre 15 y 30 líneas, se obtuvieron ${lines.length}`
    );
  });

  test("(6.e) ninguna línea supera los 70 caracteres visibles (sin códigos ANSI) (R2)", () => {
    const lines = capturePrintBanner();
    const stripped = lines.map((line) => line.replace(ANSI_CODE_RE, ""));

    for (const line of stripped) {
      assert.ok(
        line.length <= 70,
        `línea con ${line.length} caracteres supera el límite de 70: ${JSON.stringify(line)}`
      );
    }
  });

  test("(6.f) el arte ASCII usa combinaciones de ':', '=', '-', '#', '.' en cantidad mayor a 20 (R1)", () => {
    const lines = capturePrintBanner();
    const stripped = lines.map((line) => line.replace(ANSI_CODE_RE, ""));
    const joined = stripped.join("");

    const densityChars = joined.match(/[:=\-#.]/g) || [];

    assert.ok(
      densityChars.length > 20,
      `se esperaban más de 20 caracteres de densidad, se obtuvieron ${densityChars.length}`
    );
  });
});
