import * as THREE from 'three';
import { fbmNoise } from './noise';
import { BIOME_COLORS, BIOME_THRESHOLDS } from '../constantes/biomes';
import { generateBiomeMask } from './biome';

export interface TerrainParams {
  scale: number;
  amplitude: number;
  exponent: number;
  seaLevel: number;
  snowLevel: number;
}

export function generateTerrain(params: TerrainParams): THREE.Mesh {
  const size = 300;
  const segments = 300;

  const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
  });

  const plane = new THREE.Mesh(geometry, material);
  plane.rotation.x = -Math.PI / 2;

  const vertices = geometry.attributes.position;
  const colors: number[] = [];

  // Canvas pour générer la heightmap
  const canvas = document.createElement('canvas');
  canvas.width = segments + 1;
  canvas.height = segments + 1;
  const ctx = canvas.getContext('2d')!;
  const imageData = ctx.createImageData(canvas.width, canvas.height);

  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i) * params.scale;
    const y = vertices.getY(i) * params.scale;

    const biomeMask = generateBiomeMask(x, y);

    // Modulation locale
    const localAmplitude = THREE.MathUtils.lerp(4, params.amplitude, biomeMask);
    const localExponent = THREE.MathUtils.lerp(1.0, params.exponent, biomeMask);

    // Génération du bruit
    let height = fbmNoise(x, y, 5, 0.5, 2.0);
    height = (height + 1) / 2;
    height = Math.pow(height, localExponent);
    height *= localAmplitude;

    vertices.setZ(i, height);

    // Normalisation [0,1] pour la heightmap
    const h = height;

    // Position pixel
    const px = i % (segments + 1);
    const py = Math.floor(i / (segments + 1));
    const idx = (py * (segments + 1) + px) * 4;

    const val = Math.floor(h * 255);
    imageData.data[idx + 0] = val; // R
    imageData.data[idx + 1] = val; // G
    imageData.data[idx + 2] = val; // B
    imageData.data[idx + 3] = 255; // Alpha

    let color: THREE.Color;

    if (height < params.seaLevel) {
      color = BIOME_COLORS.sand;
    } else if (height < BIOME_THRESHOLDS.grass) {
      color = BIOME_COLORS.grass;
    } else if (height < BIOME_THRESHOLDS.rock) {
      color = BIOME_COLORS.rock;
    } else {
      color = BIOME_COLORS.snow;
    }

    colors.push(color.r, color.g, color.b);
  }

  ctx.putImageData(imageData, 0, 0);
  const heightTexture = new THREE.CanvasTexture(canvas);

  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  vertices.needsUpdate = true;
  geometry.computeVertexNormals();

  // On retourne aussi la heightmap via une propriété custom
  (plane as any).heightTexture = heightTexture;

  return plane;
}
