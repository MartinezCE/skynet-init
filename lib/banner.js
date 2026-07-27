import { RESET, BOLD, DIM, CYAN, BRIGHT_CYAN, WHITE } from "./colors.js";

export function printBanner() {
  console.log("");
  console.log(`${CYAN}${BOLD}   ╭──────────────────────────────────╮${RESET}`);
  console.log(`${CYAN}${BOLD}   │                                    │${RESET}`);
  console.log(`${CYAN}${BOLD}   │      🧠   ${WHITE}TOOL${BRIGHT_CYAN}-${WHITE}INIT${CYAN}${BOLD}           │${RESET}`);
  console.log(`${CYAN}${BOLD}   │                                    │${RESET}`);
  console.log(`${CYAN}${BOLD}   ╰──────────────────────────────────╯${RESET}`);
  console.log(`${WHITE}${DIM}   Scaffolding de proyectos con SDD${RESET}`);
  console.log(`${BRIGHT_CYAN}${DIM}   CLAUDE.md · AGENTS.md · subagentes · skills${RESET}`);
  console.log("");
}
