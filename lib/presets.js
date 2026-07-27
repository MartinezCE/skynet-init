import { promptCustomFolders } from "./prompt-utils.js";

// Cada opción de submenú es un dato: {key, label, build, default?}.
// runSubmenu (en menu.js) es la única función que sabe cómo recorrerlas
// e imprimirlas — agregar un preset nuevo es agregar un objeto acá,
// no tocar lógica de menú.

export const backendOptions = [
  {
    key: "a",
    label: "MVC (src/models, src/views, src/controllers, src/routes)",
    build: () => ({
      label: "Backend — MVC",
      folders: [
        { path: "src/models", description: "Modelos: entidades, acceso y validación de datos" },
        { path: "src/views", description: "Presentación: plantillas o serialización de salida" },
        { path: "src/controllers", description: "Controladores: orquestan modelo y vista, manejan requests" },
        { path: "src/routes", description: "Definición de rutas / mapeo de endpoints a controladores" },
      ],
      tests: "tests",
    }),
  },
  {
    key: "b",
    label: "Clean Architecture / Hexagonal (domain, application, infrastructure)",
    build: () => ({
      label: "Backend — Clean Architecture / Hexagonal",
      folders: [
        { path: "src/domain", description: "Entidades y lógica de negocio pura, sin dependencias de frameworks ni infraestructura" },
        { path: "src/application", description: "Casos de uso: orquestan el domain, definen los 'puertos' (interfaces) que necesita" },
        { path: "src/infrastructure", description: "Implementaciones concretas de los puertos: DB, APIs externas, frameworks" },
        { path: "src/adapters", description: "Adaptadores de entrada/salida: controllers HTTP, CLI, mensajería" },
      ],
      tests: "tests",
    }),
  },
  {
    key: "c",
    label: "Estructura personalizada",
    build: async (rl) => {
      const { folders, tests } = await promptCustomFolders(rl, "src/models, src/services, src/repositories...");
      return { label: "Backend — Personalizada", folders, tests };
    },
  },
  {
    key: "d",
    label: "Simple (src/, tests/)",
    default: true,
    build: () => ({
      label: "Backend — Simple",
      folders: [{ path: "src", description: "Código fuente de la aplicación" }],
      tests: "tests",
    }),
  },
];

// Frontend queda deliberadamente sin presets de framework (React, Vue,
// etc.): esos frameworks traen su propio generador oficial que ya
// decide la estructura interna (o la fuerza, como Next.js con app/).
// El flujo correcto es correr ese generador primero y después volver
// a tool-init con la opción 5 ("Proyecto ya iniciado") para solo
// documentar lo que el framework ya armó.
export const frontendOptions = [
  {
    key: "a",
    label: "Genérica (src/, tests/) — para cuando no usás un generador de framework",
    default: true,
    build: () => ({
      label: "Frontend — Genérica",
      folders: [{ path: "src", description: "Componentes y código de la aplicación" }],
      tests: "src/__tests__",
    }),
  },
  {
    key: "b",
    label: "Estructura personalizada",
    build: async (rl) => {
      const { folders, tests } = await promptCustomFolders(rl, "src/components, src/hooks, src/pages...");
      return { label: "Frontend — Personalizada", folders, tests };
    },
  },
];
