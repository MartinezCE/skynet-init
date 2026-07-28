import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { printBanner } from "../lib/banner.js";

describe("printBanner", () => {
  test("imprime un banner que contiene el título SKYNET y contenido del campo semántico de orquestación/agentes (R3)", () => {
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

    const output = lines.join("\n");

    assert.match(output, /SKYNET/);
    assert.match(output, /(agentes|orquesta|orquestación)/i);
  });
});
