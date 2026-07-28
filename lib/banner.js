import { RESET, BOLD, DIM, GRAY, LIGHT_GRAY, RED, BRIGHT_RED } from "./colors.js";

export function printBanner() {
  console.log("");
  console.log(`${BRIGHT_RED}${BOLD}          /\\${RESET}`);
  console.log(`${BRIGHT_RED}${BOLD}         /  \\${RESET}`);
  console.log(`${RED}${BOLD}        / /\\ \\${RESET}`);
  console.log(`${RED}${BOLD}       / /  \\ \\${RESET}`);
  console.log(`${GRAY}${BOLD}      /_/____\\_\\${RESET}`);
  console.log(`${LIGHT_GRAY}${BOLD}     ${RED}▲${GRAY}${BOLD}  ${LIGHT_GRAY}SKYNET${RESET}`);
  console.log(`${GRAY}${DIM}     orquestación de agentes de IA, sin fricción${RESET}`);
  console.log("");
}
