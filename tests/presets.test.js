import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { backendOptions, frontendOptions } from "../lib/presets.js";

// Validaciones estructurales sobre los presets: no probamos la
// interacción con readline (eso es integración/manual), pero sí
// garantizamos que los datos que consume runSubmenu son consistentes
// — esto es lo que evita, por ejemplo, dos presets con la misma key
// o un submenú sin ninguna opción "default".
function validateOptionsShape(options, submenuName) {
  test(`${submenuName}: cada key es única`, () => {
    const keys = options.map((o) => o.key);
    assert.equal(new Set(keys).size, keys.length, "hay keys duplicadas");
  });

  test(`${submenuName}: hay exactamente una opción marcada default`, () => {
    const defaults = options.filter((o) => o.default === true);
    assert.equal(defaults.length, 1, "debe haber una y solo una opción default (fallback)");
  });

  test(`${submenuName}: cada opción no interactiva (build sin await de rl) devuelve la forma esperada`, () => {
    for (const opt of options) {
      // Solo probamos las que no dependen de promptCustomFolders (que
      // requiere un readline real) — las identificamos porque su
      // build() no es async o resuelve sin necesitar `rl`.
      const result = opt.build(/* rl */ undefined);
      if (result && typeof result.then === "function") continue; // build async → se prueba aparte, requiere rl real
      assert.ok(result.label, `${opt.key} debe tener label`);
      assert.ok(Array.isArray(result.folders), `${opt.key} debe tener folders como array`);
      assert.ok("tests" in result, `${opt.key} debe tener la clave tests (puede ser string o null)`);
    }
  });
}

describe("backendOptions", () => {
  validateOptionsShape(backendOptions, "backendOptions");
});

describe("frontendOptions", () => {
  validateOptionsShape(frontendOptions, "frontendOptions");
});
