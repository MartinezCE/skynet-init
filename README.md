# tool-init

CLI agnóstico para inicializar `CLAUDE.md` y subagentes predefinidos en
cualquier proyecto.

## Instalación

Instalación global:

```bash
npm install -g tool-init
```

O sin instalar nada, usando `npx`:

```bash
npx tool-init
```

## Uso

### Scaffold inicial

```bash
tool-init
```

Corre de forma interactiva: te va a preguntar por la estructura del
proyecto (o detectarla automáticamente si ya existe) y va a generar
`CLAUDE.md`, `AGENTS.md` y los subagentes predefinidos en `.claude/agents/`.
Soporta `--dry-run` (o `-n`) para previsualizar qué se crearía sin tocar
nada:

```bash
tool-init --dry-run
```

### Actualizar un proyecto ya inicializado

```bash
tool-init update
```

Aplica mejoras posteriores de los templates (por ejemplo, una skill nueva)
a un proyecto que ya fue inicializado con `tool-init`, sin pisar los
archivos que el usuario modificó a mano. Requiere que el proyecto tenga
`.tool-init/manifest.json` (generado automáticamente por el scaffold
inicial) — si no existe, el comando no modifica nada y avisa por consola.

También soporta `--dry-run` (o `-n`) para previsualizar qué se
actualizaría antes de aplicarlo:

```bash
tool-init update --dry-run
```

## Publicar una versión nueva

Pasos para un mantenedor que quiere publicar una nueva versión del paquete
en npm:

1. Correr `npm test` y confirmar que la suite pasa.
2. Confirmar que `git status` está limpio (todo commiteado).
3. Correr `npm login` (una sola vez, si la sesión no está activa) con una
   cuenta que tenga permisos de publicación sobre el paquete `tool-init`.
4. Correr `npm version <patch|minor|major>` según corresponda al cambio —
   esto actualiza `package.json.version` y crea un commit y un tag git.
5. (Opcional, recomendado) Correr `npm publish --dry-run` para verificar
   qué se va a publicar antes de hacerlo de verdad.
6. Correr `npm publish` para publicar el tarball a la registry pública de
   npm.
7. Correr `git push --follow-tags` para subir el commit y el tag creados
   por `npm version`.
