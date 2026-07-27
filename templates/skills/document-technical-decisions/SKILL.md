---
name: document-technical-decisions
description: Usar cuando se descubre una restricción no obvia (comportamiento de una API externa, límite de un servicio, workaround necesario) que futuros desarrolladores o agentes necesitarían conocer antes de tocar ese código.
---

# Documentar decisiones técnicas no triviales

Cuando encuentres o tomes una decisión técnica que no sea obvia leyendo
el código — por ejemplo: una API externa que falla en silencio sin
headers específicos, un ID hardcodeado por una limitación de free tier,
un workaround para un bug de una librería — documentala en DOS lugares,
no solo uno:

1. **En el código**, como comentario junto a la línea afectada: qué
   pasa, por qué, y qué pasaría si se "corrige" sin saber esto.
2. **En `CLAUDE.md` o `AGENTS.md`** del proyecto, bajo la sección de
   restricciones conocidas, para que cualquier agente futuro (u otro
   desarrollador) lo vea sin tener que leer todo el código primero.

## Formato sugerido para el comentario en código

```
// RESTRICCIÓN: <qué pasa y por qué>
// Sin esto: <qué falla, y cómo se manifiesta el fallo>
// Descubierto: <cómo se identificó, si no es obvio>
```

## Por qué importa

La peor clase de bug es la que no dispara ningún error — una API que
devuelve 200 con payload vacío en vez de fallar explícitamente, por
ejemplo. Sin documentación explícita, alguien va a "optimizar" o
"limpiar" ese código pensando que el detalle raro era innecesario, y
va a reintroducir el bug silenciosamente.
