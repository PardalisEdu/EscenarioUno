// El motor del juego: `@pardalis/escenario-engine` (versión 3.0), instalado desde GitHub.
// Todo el escenario importa el motor desde aquí, para que cambiar de versión o de origen sea tocar un solo archivo.

export { crearEscenario, ErrorDeEscenario } from '@pardalis/escenario-engine';
export type {
  AnimacionDeImagen,
  AvisoDeDialogo,
  AvisoDeMinijuego,
  CambiosDeEstado,
  ContextoDeMinijuego,
  CuadrosDeAsset,
  ImagenAnimable,
  Juego,
  Minijuego,
  Partida,
  ResultadoDeMinijuego,
  ValorDeEstado,
} from '@pardalis/escenario-engine';
