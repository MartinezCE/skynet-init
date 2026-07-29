# Roadmap — mejoras futuras

> Cargar solo si el humano pide explícitamente trabajar en alguna de
> estas integraciones. NO son features `pending` en `feature_list.json`
> todavía — si se decide encararlas, primero se agregan como feature
> real y pasan por el flujo SDD normal (spec-author → aprobación →
> implementer → reviewer), igual que cualquier otro cambio.

- **Integración con MCP de GitHub:** que el `leader`/`spec-author` puedan
  leer issues, PRs y contexto de un repo real de GitHub como fuente de
  verdad para generar specs, en vez de depender solo de lo que el humano
  describe a mano.
- **Integración con MCP de Jira:** tomar tickets de Jira como origen de
  features para `feature_list.json`, mapeando el ciclo de vida de un
  ticket (To Do → In Progress → Done) al flujo SDD existente
  (`pending → spec_ready → in_progress → done`).
- **Integración con MCP de Figma:** que el `spec-author` pueda leer
  diseños de Figma como input para features de Frontend, generando
  `design.md` con referencias concretas a componentes/specs visuales
  en vez de descripciones puramente textuales.

**Nota de alcance:** estas integraciones implican que `skynet-init` deje
de ser una herramienta 100% local/sin dependencias (hoy no tiene ninguna
dependencia externa) — cualquier spec futura sobre esto debe documentar
explícitamente ese trade-off y cómo se gestionan credenciales/tokens de
forma segura, antes de pasar a diseño técnico. Probablemente conviene
partir esto en 3 features separadas (una por integración) en vez de una
sola, dado que cada una toca un dominio bastante independiente.
