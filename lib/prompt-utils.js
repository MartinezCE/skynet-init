export async function ask(rl, question) {
  return (await rl.question(question)).trim();
}

// Loop genérico para armar carpetas a mano. Usado tanto por el submenú
// de Backend como el de Frontend en su opción "Personalizada" — antes
// estaba duplicado en los dos lugares.
export async function promptCustomFolders(rl, ejemploHint) {
  console.log("\nAgregá carpetas de código una por una.");
  if (ejemploHint) console.log(`Ejemplo: ${ejemploHint}`);
  console.log("Dejá el nombre vacío cuando termines.\n");

  const folders = [];
  while (true) {
    const path = await ask(rl, `Carpeta #${folders.length + 1} (vacío para terminar): `);
    if (!path) break;
    const description = await ask(rl, `  Descripción breve de "${path}" (opcional): `);
    folders.push({ path, description: description || "Sin descripción" });
  }
  const tests = (await ask(rl, "\nCarpeta de tests (ej. tests, __tests__, spec): ")) || "tests";
  return { folders, tests };
}
