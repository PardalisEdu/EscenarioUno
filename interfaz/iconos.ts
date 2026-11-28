// Los iconos dibujados de la interfaz (jugar, empezar de nuevo, la listita, la casita, las bocinas).
// Son SVG pequeños escritos aquí, con el mismo estilo que el arte: contorno café grueso y colores planos.
// Van en el código y no en archivos porque se usan dentro de botones y deben verse desde el primer cuadro.

const TINTA = '#572d09';

/** Triángulo de «jugar», blanco con contorno. */
export const ICONO_JUGAR = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M38 24 Q34 22 34 27 L34 73 Q34 78 38 76 L78 53 Q82 50 78 47 Z" fill="#fff" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/></svg>`;

/** Flecha que da la vuelta: «otra vez». */
export const ICONO_OTRA_VEZ = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M74 58 A26 26 0 1 1 66 31" fill="none" stroke="${TINTA}" stroke-width="20" stroke-linecap="round"/><path d="M74 58 A26 26 0 1 1 66 31" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M56 16 L80 26 L62 44 Z" fill="#fff" stroke="${TINTA}" stroke-width="6" stroke-linejoin="round"/></svg>`;

/** Una flecha gorda hacia abajo: «hay más, desliza». Se gira para apuntar hacia arriba. */
export const ICONO_FLECHA_ABAJO = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 18 V62" fill="none" stroke="${TINTA}" stroke-width="22" stroke-linecap="round"/><path d="M50 18 V62" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/><path d="M24 54 L50 84 L76 54 Z" fill="#fff" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/></svg>`;

/** La listita del mandado: una hoja con su franja rosa, dos renglones y una palomita. */
export const ICONO_LISTA = `<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(-6 50 50)"><rect x="18" y="10" width="64" height="80" rx="10" fill="#fff6e0" stroke="${TINTA}" stroke-width="7"/><path d="M21 13 H79 V28 H21 Z" fill="#e8338b"/><rect x="18" y="10" width="64" height="80" rx="10" fill="none" stroke="${TINTA}" stroke-width="7"/><circle cx="34" cy="46" r="7" fill="#5db648" stroke="${TINTA}" stroke-width="4"/><path d="M46 46 H70" stroke="${TINTA}" stroke-width="6" stroke-linecap="round"/><circle cx="34" cy="68" r="7" fill="#fed449" stroke="${TINTA}" stroke-width="4"/><path d="M46 68 H66" stroke="${TINTA}" stroke-width="6" stroke-linecap="round"/></g></svg>`;

/** La casita: techo rojo, paredes de papel y una puerta. */
export const ICONO_CASA = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M24 48 V84 H76 V48" fill="#fff6e0" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/><path d="M14 52 L50 18 L86 52 Z" fill="#e94b35" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/><rect x="42" y="60" width="16" height="24" rx="4" fill="#9b5a2b" stroke="${TINTA}" stroke-width="5"/></svg>`;

/** Una bocina pequeña: «toca para oír». */
export const ICONO_BOCINA = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M20 40 H36 L56 22 V78 L36 60 H20 Z" fill="#fed449" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/><path d="M68 36 Q78 50 68 64" fill="none" stroke="${TINTA}" stroke-width="7" stroke-linecap="round"/><path d="M78 26 Q94 50 78 74" fill="none" stroke="${TINTA}" stroke-width="7" stroke-linecap="round"/></svg>`;


/** La bocina del botón de sonido, sonando: amarilla con dos ondas. */
export const ICONO_SONIDO_PRENDIDO = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M16 39 H32 L52 21 V79 L32 61 H16 Z" fill="#fed449" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/><path d="M64 37 Q73 50 64 63" fill="none" stroke="${TINTA}" stroke-width="7" stroke-linecap="round"/><path d="M75 27 Q90 50 75 73" fill="none" stroke="${TINTA}" stroke-width="7" stroke-linecap="round"/></svg>`;

/** La bocina del botón de sonido, callada: la misma bocina con una tache rosa en lugar de las ondas. */
export const ICONO_SONIDO_APAGADO = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M16 39 H32 L52 21 V79 L32 61 H16 Z" fill="#fed449" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/><path d="M64 38 L86 62 M86 38 L64 62" stroke="${TINTA}" stroke-width="15" stroke-linecap="round"/><path d="M64 38 L86 62 M86 38 L64 62" stroke="#e8338b" stroke-width="6" stroke-linecap="round"/></svg>`;
