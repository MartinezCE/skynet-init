import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { buildEstructuraTexto } from "../lib/scaffold.js";

describe("buildEstructuraTexto", () => {
  test("cuando no hay carpetas, devuelve el mensaje de 'sin estructura'", () => {
    const texto = buildEstructuraTexto({ folders: [], tests: null });
    assert.match(texto, /Sin estructura fija definida/);
  });

  test("incluye una fila de tabla por cada carpeta, con su descripción", () => {
    const structure = {
      label: "Backend — MVC",
      folders: [
        { path: "src/models", description: "Modelos" },
        { path: "src/controllers", description: "Controladores" },
      ],
      tests: "tests",
    };
    const texto = buildEstructuraTexto(structure);

    assert.match(texto, /\| `src\/models\/` \| Modelos \|/);
    assert.match(texto, /\| `src\/controllers\/` \| Controladores \|/);
    assert.match(texto, /\| `tests\/` \| Tests \|/);
  });

  test("incluye el label del tipo de proyecto", () => {
    const texto = buildEstructuraTexto({
      label: "Frontend — Genérica",
      folders: [{ path: "src", description: "Código" }],
      tests: "src/__tests__",
    });
    assert.match(texto, /Frontend — Genérica/);
  });

  test("cuando isExisting es true, agrega la nota de 'no modificado'", () => {
    const texto = buildEstructuraTexto({
      label: "Proyecto ya iniciado (detectado)",
      folders: [{ path: "app", description: "Detectada" }],
      tests: null,
      isExisting: true,
    });
    assert.match(texto, /skynet-init no creó ni modificó ninguna/);
  });

  test("cuando isExisting es false/undefined, NO agrega la nota de 'no modificado'", () => {
    const texto = buildEstructuraTexto({
      label: "Backend — Simple",
      folders: [{ path: "src", description: "Código" }],
      tests: "tests",
    });
    assert.doesNotMatch(texto, /skynet-init no creó ni modificó ninguna/);
  });

  test("cuando structure.tests es null, no incluye una fila de Tests", () => {
    const texto = buildEstructuraTexto({
      label: "Monorepo",
      folders: [
        { path: "packages/api/src", description: "src de api" },
        { path: "packages/api/tests", description: "tests de api" },
      ],
      tests: null,
    });
    // No debería haber una fila de tests "extra" además de las de folders
    const filasTests = (texto.match(/\| Tests \|/g) || []).length;
    assert.equal(filasTests, 0);
  });
});
