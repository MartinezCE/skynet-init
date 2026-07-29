import { RESET, BOLD, DIM, CYAN, BRIGHT_CYAN, WHITE } from "./colors.js";

export function printBanner() {
  console.log("");
  // Forma 1: rombo/diamante pequeño, centrado arriba (dos triángulos unidos
  // por su base más ancha), separado por espacio en blanco real de las
  // formas de abajo — sin ninguna barra que las conecte.
  console.log(`${CYAN}                                 #${RESET}`);
  console.log(`${CYAN}                                #=#${RESET}`);
  console.log(`${BRIGHT_CYAN}                               #=:=#${RESET}`);
  console.log(`${BRIGHT_CYAN}${BOLD}                              #=:.:=#${RESET}`);
  console.log(`${BRIGHT_CYAN}                               #=:=#${RESET}`);
  console.log(`${CYAN}                                #=#${RESET}`);
  console.log(`${CYAN}                                 #${RESET}`);
  console.log("");
  // Formas 2 y 3: dos triángulos (base hacia abajo), uno a la izquierda y
  // uno a la derecha, con hueco central en blanco entre ambos y respecto
  // al rombo de arriba — el espacio negativo entre las 3 formas dibuja una
  // silueta tipo "Y".
  console.log(`${BRIGHT_CYAN}         #                                                #${RESET}`);
  console.log(`${CYAN}        #=#                                              #=#${RESET}`);
  console.log(`${CYAN}       #=:=#                                            #=:=#${RESET}`);
  console.log(`${CYAN}      #=:.:=#                                          #=:.:=#${RESET}`);
  console.log(`${CYAN}     #=:...:=#                                        #=:...:=#${RESET}`);
  console.log(`${BRIGHT_CYAN}    #=:.....:=#                                      #=:.....:=#${RESET}`);
  console.log(`${BRIGHT_CYAN}   #=:.......:=#                                    #=:.......:=#${RESET}`);
  console.log(`${BRIGHT_CYAN}${BOLD}  #=:.........:=#                                  #=:.........:=#${RESET}`);
  console.log(`${WHITE}${BOLD}                          SKYNET${RESET}`);
  console.log(`${CYAN}${DIM}     orquestación de agentes de IA, sin fricción${RESET}`);
  console.log("");
}
