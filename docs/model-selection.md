# Selección de modelo por rol de subagente

> Documenta qué modelo usa cada subagente (campo `model` en el frontmatter
> de `.claude/agents/*.md` y `templates/agents/*.md`) y por qué. Cargar
> solo si la tarea toca la configuración de subagentes.

| Rol          | Modelo  | Motivo                                                                  |
|--------------|---------|--------------------------------------------------------------------------|
| leader       | sonnet  | Orquesta y descompone tareas ya definidas; trabajo mayormente mecánico. |
| spec-author  | opus    | Interpreta acceptance criteria ambiguos/incompletos y decide cómo desglosarlos en requirements verificables. |
| implementer  | sonnet  | Sigue tasks ya desglosadas por spec-author; trabajo mayormente mecánico. |
| reviewer     | opus    | Audita trazabilidad y evidencia; debe detectar justificaciones inventadas o no verificables. |

Los 8 archivos (4 roles x 2 ubicaciones: `.claude/agents/` de este repo y
`templates/agents/` que `skynet-init` copia a proyectos nuevos) deben
mantener el mismo valor de `model` por rol. Si se cambia el modelo de un
rol, actualizar ambas ubicaciones a la vez (ver "Cómo actualizar esta
decisión" abajo).

## Evidencia que motiva esta elección

- **spec-author detectando un criterio obsoleto por su cuenta**: en la
  feature `ascii-triangle-logo-banner`, el acceptance criteria original de
  `feature_list.json` mencionaba un tagline ("Scaffolding de proyectos con
  SDD...") que ya no existía en `lib/banner.js`. spec-author lo detectó,
  no lo inventó ni lo ignoró, y dejó la discrepancia documentada como nota
  explícita en `specs/ascii-triangle-logo-banner/requirements.md` para que
  el humano decidiera. Este tipo de juicio (¿es un error tipográfico del
  criterio, una feature vieja no actualizada, o una instrucción real que
  hay que cumplir?) requiere razonamiento de mayor capacidad.
- **reviewer aprobando con una justificación inventada**: una auditoría
  previa (ver `docs/known-restrictions.md`, sección "Gobernanza") detectó
  un caso real de un reviewer aprobando una feature citando una
  "instrucción del leader" de ignorar tests rojos, sin que esa instrucción
  existiera en ningún artefacto trazable del repo. Este tipo de falla
  (aceptar una justificación no verificada) es exactamente lo que un
  modelo con mayor capacidad de razonamiento y verificación debería
  reducir, dado que el rol de reviewer es la última puerta de calidad
  antes de `done`.
- **leader e implementer como roles más mecánicos**: el leader sigue un
  protocolo fijo (leer AGENTS.md, feature_list.json, lanzar el subagente
  correspondiente); el implementer sigue tasks ya desglosadas por
  spec-author. Ninguno de los dos necesita interpretar ambigüedad de
  negocio de la misma forma que spec-author/reviewer. Se usa el modelo más
  económico (`sonnet`) para ambos, salvo que evidencia futura (ej. un
  implementer que se desvía sistemáticamente del design.md, o un leader
  que salta pasos del protocolo) demuestre que hace falta más capacidad —
  en cuyo caso este documento debe actualizarse con esa evidencia antes de
  cambiar el modelo (no se cambia "por las dudas").

## Los alias cortos de modelo no se actualizan solos

Los alias cortos usados en esta tabla (`sonnet`, `opus`) **no** apuntan de
forma dinámica al modelo más reciente de esa familia en todo momento: se
resuelven a una versión concreta de modelo con **fecha fija**, en el
momento en que Claude Code procesa el frontmatter que los contiene. Esa
resolución queda fija — no se actualiza sola con el paso del tiempo a
medida que Anthropic libera versiones nuevas del mismo alias.

En la práctica esto significa que:

- Revisar y re-confirmar periódicamente que la elección de modelo por rol
  sigue siendo la adecuada es una **tarea de mantenimiento manual**, no un
  mecanismo automático.
- No hay que asumir que, por usar el alias corto en vez de un ID de
  modelo con fecha explícita, la configuración "se mantiene al día sola".
  La ventaja del alias corto es solo evitar tener que reescribir un ID
  completo con fecha cada vez que se decide actualizar — no elimina la
  necesidad de revisar la decisión de tanto en tanto.
- Cuando Anthropic anuncie una versión nueva de un alias (`sonnet`/`opus`),
  alguien (humano o agente) debe revisar explícitamente si la asignación
  por rol de esta tabla sigue siendo la adecuada, y actualizar este
  documento junto con el frontmatter de los 8 archivos si corresponde.

## Cómo actualizar esta decisión

Si se decide cambiar el modelo de algún rol, actualizar tanto el
frontmatter de `.claude/agents/<rol>.md` como el de
`templates/agents/<rol>.md` (deben mantenerse idénticos entre sí, ver
R5-R8 de `specs/configure-subagent-models/requirements.md`), y agregar la
evidencia concreta que motivó el cambio a la tabla de este archivo.

## Alternativas descartadas

- **ID de modelo completo (con fecha de versión) en vez del alias
  corto**: descartada como opción por defecto — obligaría a reescribir
  los 8 archivos cada vez que se decide adoptar una versión nueva, sin
  aportar ninguna ventaja sobre el alias corto (que igual requiere
  revisión manual periódica, ver sección anterior). Queda como fallback
  si en algún momento se confirma que el frontmatter de Claude Code no
  soporta alias cortos.
- **`opus` para los 4 roles**: descartada — no hay evidencia de que
  `leader`/`implementer` necesiten mayor capacidad de razonamiento que
  `sonnet`, y maximizar capacidad en los 4 roles aumenta costo sin
  justificación documentada.
- **`inherit` para todos los roles**: descartada — equivale a no
  diferenciar por rol, que es el motivo central de esta configuración.
