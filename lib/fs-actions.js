import { mkdirSync, copyFileSync, writeFileSync, existsSync } from "fs";

// Encapsula CADA operación que toca el filesystem detrás de una
// interfaz común. El resto del código (scaffold.js) llama siempre a
// actions.mkdir / actions.copyFile / actions.writeFile sin saber si
// está en modo real o dry-run — la decisión vive en un solo lugar.
//
// Esto es el patrón Strategy: dos implementaciones intercambiables de
// la misma interfaz, elegidas en tiempo de ejecución según un flag.
export function createFsActions(dryRun) {
  if (dryRun) {
    return {
      dryRun: true,
      mkdir(path) {
        console.log(`   [preview] crearía carpeta: ${path}`);
      },
      copyFile(srcPath, destPath, label) {
        if (existsSync(destPath)) {
          console.log(`   [preview] ${label} ya existe, se saltearía`);
          return false;
        }
        console.log(`   [preview] crearía archivo: ${label}`);
        return true;
      },
      writeFile(path, _content, label) {
        if (existsSync(path)) {
          console.log(`   [preview] ${label ?? path} ya existe, se saltearía`);
          return false;
        }
        console.log(`   [preview] crearía archivo: ${label ?? path}`);
        return true;
      },
      overwriteFile(path, _content, label) {
        console.log(`   [preview] actualizaría: ${label ?? path}`);
        return true;
      },
    };
  }

  return {
    dryRun: false,
    mkdir(path) {
      mkdirSync(path, { recursive: true });
    },
    copyFile(srcPath, destPath, label) {
      if (existsSync(destPath)) {
        console.log(`⚠️  ${label} ya existe, no lo sobreescribo.`);
        return false;
      }
      copyFileSync(srcPath, destPath);
      console.log(`✅ ${label} creado`);
      return true;
    },
    writeFile(path, content, label) {
      if (existsSync(path)) {
        console.log(`⚠️  ${label ?? path} ya existe, no lo sobreescribo.`);
        return false;
      }
      writeFileSync(path, content, "utf-8");
      if (label) console.log(`✅ ${label} creado`);
      return true;
    },
    overwriteFile(path, content, label) {
      writeFileSync(path, content, "utf-8");
      console.log(`🔄 ${label ?? path} actualizado`);
      return true;
    },
  };
}
