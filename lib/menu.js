import { createInterface } from "readline/promises";
import { ask } from "./prompt-utils.js";
import { backendOptions, frontendOptions } from "./presets.js";
import { detectExistingStructure } from "./detect-existing.js";

// Único lugar que sabe imprimir un submenú y resolver la elección.
async function runSubmenu(rl, title, options) {
  const backKey = String.fromCharCode("a".charCodeAt(0) + options.length);

  console.log(`\n-- ${title} --`);
  for (const opt of options) console.log(`  ${opt.key}) ${opt.label}`);
  console.log(`  ${backKey}) Volver al menú principal`);

  const choice = (await ask(rl, `\nElegí una opción [a-${backKey}]: `)).toLowerCase();
  if (choice === backKey) return "back";

  const selected = options.find((o) => o.key === choice) ?? options.find((o) => o.default);
  return selected.build(rl);
}

// Loop de paquetes para monorepo — antes solo pedía UN paquete
// (packages/<nombre>/src). Ahora agrega tantos como se necesiten
// (ej. api, web, shared), cada uno con su propio src/ y tests/.
async function promptMonorepo(rl) {
  console.log("\n-- Monorepo --");
  console.log("Agregá paquetes uno por uno (ej. api, web, shared).");
  console.log("Cada paquete recibe su propia carpeta <paquete>/src y <paquete>/tests.");
  console.log("Dejá el nombre vacío cuando termines.\n");

  const folders = [];
  let count = 0;

  while (true) {
    const pkgName = await ask(rl, `Paquete #${count + 1} (vacío para terminar): `);
    if (!pkgName) break;
    const description = await ask(rl, `  Descripción breve de "${pkgName}" (opcional): `);
    const desc = description || `Código fuente del paquete "${pkgName}"`;

    folders.push({ path: `packages/${pkgName}/src`, description: desc });
    folders.push({ path: `packages/${pkgName}/tests`, description: `Tests del paquete "${pkgName}"` });
    count++;
  }

  if (folders.length === 0) {
    folders.push({ path: "packages/app/src", description: 'Código fuente del paquete "app"' });
    folders.push({ path: "packages/app/tests", description: 'Tests del paquete "app"' });
  }

  // Cada paquete ya trae su propio tests/ dentro de folders — no hay
  // un único "tests" global para todo el monorepo.
  return { label: "Monorepo", folders, tests: null };
}

const MAIN_MENU_WARNING = [
  '⚠️  Antes de elegir: si tu stack tiene su propio generador oficial',
  '   (create-next-app, npm create vite@latest, nest new, ng new,',
  '   vue create, rails new, etc.), corré ESE comando primero. Después',
  '   volvé a correr tool-init y elegí la opción 5 ("Proyecto ya',
  '   iniciado") para que solo documente lo que el framework ya armó,',
  '   sin crear carpetas que puedan pisarlo. Esto aplica en especial a',
  '   Frontend: React, Vue, Next.js, Angular, etc. siempre deberían',
  '   generarse con su propio CLI primero.\n',
].join("\n");

export async function promptStructure(cwd) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  console.log(MAIN_MENU_WARNING);

  while (true) {
    console.log("¿Qué tipo de proyecto es?");
    console.log("  1) Backend / API");
    console.log("  2) Frontend");
    console.log("  3) CLI tool           (src/, tests/)");
    console.log("  4) Monorepo           (varios paquetes, cada uno con src/ y tests/)");
    console.log("  5) Proyecto ya iniciado (detecta lo existente, no crea carpetas)");
    console.log("  6) Sin estructura (no crear carpetas)");

    const choice = await ask(rl, "\nElegí una opción [1-6]: ");

    if (choice === "1") {
      const result = await runSubmenu(rl, "Backend / API", backendOptions);
      if (result === "back") continue;
      rl.close();
      return result;
    }

    if (choice === "2") {
      const result = await runSubmenu(rl, "Frontend", frontendOptions);
      if (result === "back") continue;
      rl.close();
      return result;
    }

    if (choice === "3") {
      rl.close();
      return {
        label: "CLI tool",
        folders: [{ path: "src", description: "Código fuente del CLI" }],
        tests: "tests",
      };
    }

    if (choice === "4") {
      const result = await promptMonorepo(rl);
      rl.close();
      return result;
    }

    if (choice === "5") {
      rl.close();
      return detectExistingStructure(cwd);
    }

    // "6" o cualquier otra cosa
    rl.close();
    return { label: "Sin estructura", folders: [], tests: null };
  }
}
