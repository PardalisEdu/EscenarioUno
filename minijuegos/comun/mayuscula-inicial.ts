// Pone en mayúscula la primera letra de una frase: «lechuga» → «Lechuga».
// Los nombres de las verduras y los números se guardan en minúsculas porque casi siempre van a media frase;
// cuando abren una frase, la voz sintetizada la lee mejor con mayúscula.

export function conMayusculaInicial(frase: string): string {
  return frase.charAt(0).toLocaleUpperCase('es') + frase.slice(1);
}
