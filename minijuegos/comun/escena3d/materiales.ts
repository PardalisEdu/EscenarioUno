// Los colores y el contorno de las figuras con volumen, para que se vean como los dibujos del escenario
// (docs/ARTE.md): colores planos, sin degradados, y un contorno café grueso alrededor de cada cosa.
//
// - Color plano: en vez de un sombreado suave, cada figura tiene solo dos tonos: el suyo donde le da la luz
//   y uno un poco más oscuro donde no. Es la «segunda forma plana» de la guía de arte.
// - Contorno: la misma figura, un poquito inflada, pintada de tinta y vista por dentro. Como solo se le ve
//   lo que sobresale, queda una orilla café alrededor.

import { BackSide, Color, DataTexture, MeshBasicMaterial, MeshToonMaterial, NearestFilter, RedFormat, ShaderMaterial } from 'three';
import type { Texture } from 'three';

/** La paleta de docs/ARTE.md. Las figuras nuevas deben usar estos colores. */
export const COLORES = {
  tinta: '#572d09',
  amarillo: '#fed449',
  amarilloClaro: '#ffe27b',
  crema: '#fff6e0',
  rosaNariz: '#f8b093',
  rosaMexicano: '#e8338b',
  rosaClaro: '#f7a1c4',
  turquesa: '#17b5b0',
  turquesaClaro: '#8fdcd6',
  naranja: '#f58220',
  morado: '#7b3fa0',
  verde: '#3aa655',
  verdeClaro: '#9bd16b',
  rojo: '#e2452f',
  azul: '#2f6fd0',
  maderaClara: '#d99a5b',
  madera: '#b9783f',
  maderaOscura: '#8a5428',
} as const;


/** El grosor del contorno, como parte del alto del lienzo: en un lienzo de 600 píxeles de alto mide unos 4. */
const GROSOR_DEL_CONTORNO = 0.007;
const GRADOS_POR_RADIAN = 180 / Math.PI;

/**
 * Los tonos del color plano, de la cara que le da la espalda a la luz (el primero) a la que la mira de frente
 * (el último). 255 es el color tal cual. Solo hay dos tonos distintos: sombra y luz, sin pasos intermedios.
 */
const TONO_DE_SOMBRA = 150;
const TONO_DE_LUZ = 255;
const TONOS_DEL_COLOR_PLANO = [
  TONO_DE_SOMBRA, TONO_DE_SOMBRA, TONO_DE_SOMBRA, TONO_DE_SOMBRA, TONO_DE_LUZ, TONO_DE_LUZ, TONO_DE_LUZ, TONO_DE_LUZ,
];

let texturaDeTonos: DataTexture | undefined;

/** La tirita de tonos que Three.js consulta para decidir si un punto está en luz o en sombra. */
function tonosDelColorPlano(): DataTexture {
  if (texturaDeTonos === undefined) {
    texturaDeTonos = new DataTexture(new Uint8Array(TONOS_DEL_COLOR_PLANO), TONOS_DEL_COLOR_PLANO.length, 1, RedFormat);
    // «El más cercano»: sin esto los tonos se mezclarían entre sí y volvería el degradado.
    texturaDeTonos.minFilter = NearestFilter;
    texturaDeTonos.magFilter = NearestFilter;
    texturaDeTonos.needsUpdate = true;
  }
  return texturaDeTonos;
}

/** El material de una figura de un solo color. `dibujo` le pone encima una textura (franjas, cuadritos, un dibujo). */
export function colorPlano(color: string, dibujo?: Texture): MeshToonMaterial {
  const material = new MeshToonMaterial({ color, gradientMap: tonosDelColorPlano() });
  if (dibujo !== undefined) {
    material.map = dibujo;
  }
  return material;
}

/** Un color que no cambia con la luz ni lleva sombra: para la tinta, las sombras del piso y los rayos de luz. */
export function colorSinLuz(color: string, opacidad = 1): MeshBasicMaterial {
  return new MeshBasicMaterial({ color, transparent: opacidad < 1, opacity: opacidad, depthWrite: opacidad === 1 });
}

let materialDelContorno: ShaderMaterial | undefined;

/**
 * El material del contorno. Es un programa cortito para la tarjeta de video: mueve cada punto de la figura
 * hacia afuera (en la dirección de su «normal») y lo pinta de tinta. Mientras más lejos está el punto de la
 * cámara, más se mueve: así el contorno mide lo mismo en pantalla esté cerca o lejos.
 */
export function contornoDeTinta(): ShaderMaterial {
  if (materialDelContorno === undefined) {
    materialDelContorno = new ShaderMaterial({
      uniforms: {
        tinta: { value: new Color(COLORES.tinta) },
        // Lo que hay que mover un punto, por cada unidad de distancia a la cámara, para que en pantalla sea el grosor
        // pedido. Depende de la cámara: lo pone `ajustarContornoALaCamara` al crear la escena.
        grosorPorDistancia: { value: 0 },
      },
      vertexShader: `
        uniform float grosorPorDistancia;
        void main() {
          vec4 puntoVistoDesdeLaCamara = modelViewMatrix * vec4(position, 1.0);
          vec3 haciaAfuera = normalize(normalMatrix * normal);
          float distancia = -puntoVistoDesdeLaCamara.z;
          puntoVistoDesdeLaCamara.xyz += haciaAfuera * grosorPorDistancia * distancia;
          gl_Position = projectionMatrix * puntoVistoDesdeLaCamara;
        }`,
      fragmentShader: `
        uniform vec3 tinta;
        void main() {
          gl_FragColor = vec4(tinta, 1.0);
          #include <colorspace_fragment>
        }`,
      // «Por dentro»: solo se dibujan las caras que le dan la espalda a la cámara, o sea, la orilla.
      side: BackSide,
    });
  }
  return materialDelContorno;
}

/**
 * Ajusta el contorno a la cámara de la escena que se va a dibujar, para que mida lo mismo en pantalla sea cual
 * sea su apertura (qué tan abierta es su vista). Lo llama la escena al crearse; como solo hay un minijuego
 * abierto a la vez, todas las figuras comparten el mismo contorno.
 */
export function ajustarContornoALaCamara(aperturaEnGrados: number): void {
  const mediaApertura = aperturaEnGrados / 2 / GRADOS_POR_RADIAN;
  contornoDeTinta().uniforms['grosorPorDistancia']!.value = GROSOR_DEL_CONTORNO * 2 * Math.tan(mediaApertura); // el material se acaba de crear con ese campo
}
