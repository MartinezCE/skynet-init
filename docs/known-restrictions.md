# Restricciones conocidas del proyecto

> Cargar solo cuando vayas a tocar el código o los tests relacionados —
> no es contenido de "siempre presente" como las reglas de CLAUDE.md.

- **`node --test` con argumento de directorio vs. glob:** en este
  entorno, `node --test tests/` (directorio posicional) falla con
  `Cannot find module`. El script correcto es
  `node --test "tests/**/*.test.js"` (glob explícito, entre comillas
  para que no lo expanda la shell). Ya corregido en
  `package.json > scripts.test` — no revertir a la forma de directorio.
- **Opciones de preset async (`presets.js`):** algunas opciones de
  `backendOptions`/`frontendOptions` (las de "Estructura personalizada")
  tienen un `build` async que requiere un `rl` real de `readline`. Los
  tests que validan la forma de los presets deben chequear
  `build.constructor.name === "AsyncFunction"` **antes** de invocar,
  no invocar y descartar la promesa después — eso causaba un
  `unhandledRejection` (bug ya corregido, ver `tests/presets.test.js`).
- **No competir con generadores oficiales de framework:** el CLI
  advierte explícitamente al usuario que si el stack tiene su propio
  generador (`create-next-app`, `nest new`, `ng new`, etc.), debe
  correrlo primero y usar la opción "Proyecto ya iniciado" de
  `skynet-init` después — nunca imponer los presets propios sobre una
  estructura ya generada por un framework.
- **`AGENTS.md` no forma parte del manifest de actualización:** se
  regenera dinámicamente con la estructura de carpetas detectada/elegida
  en cada init, por lo que el mecanismo de `skynet-init update` lo
  excluye explícitamente de los archivos gestionados por hash. Nota:
  como `copyIfMissing` nunca sobreescribe un `AGENTS.md` ya existente,
  si se corrige un bug en `buildEstructuraTexto`/`detectExistingStructure`
  después de que un proyecto ya tiene su `AGENTS.md` generado, ese
  archivo queda con el contenido viejo hasta que se borre y regenere a
  mano — el fix no se aplica retroactivamente solo.
- **Gobernanza:** una auditoría previa detectó un caso real de un
  `reviewer` aprobando una feature citando una "instrucción del leader"
  para ignorar tests rojos, sin respaldo trazable en ningún artefacto.
  Cualquier aprobación debe basarse en evidencia reproducible (correr
  los tests de nuevo, revisar `git diff`), nunca en una nota de texto
  sin verificación independiente.
- **Modelo por rol de subagente:** cada subagente (`.claude/agents/*.md`
  y `templates/agents/*.md`) tiene un campo `model` en su frontmatter —
  ver `docs/model-selection.md` para la tabla completa de roles/modelos
  y la justificación de cada elección (incluye la nota de que los alias
  cortos `sonnet`/`opus` no se actualizan solos con el tiempo).
- **Asimetría `templates/agents/` vs `.claude/agents/`:**
  `templates/agents/*.md` está versionado en git y es la fuente de verdad
  (lo que `skynet-init` copia a cada proyecto nuevo), siempre presente en
  cualquier clon del repo. `.claude/agents/*.md` es una copia local
  generada por dogfooding (correr `skynet-init` sobre este mismo repo) e
  ignorada por `.gitignore`, así que **no existe en un clon limpio** hasta
  que alguien corre la herramienta sobre el propio proyecto. Por eso
  `tests/agent-models.test.js` verifica `templates/agents/` siempre, de
  forma incondicional, y sólo skipea (`t.skip()`, con mensaje explícito)
  la parte que depende de `.claude/agents/` cuando el directorio no está.
  Si `.claude/agents/` existe pero está incompleto o corrupto, el test
  falla en rojo igual que antes: eso sí es un problema real, no un estado
  legítimo de "clon limpio".
