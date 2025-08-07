import { createNoise2D } from 'simplex-noise';

const noise2D = createNoise2D();

/**
 * Génère un bruit fractal (FBM) basé sur le Simplex noise.
 * @param x coordonnée X
 * @param y coordonnée Y
 * @param octaves nombre de couches de bruit
 * @param persistence diminution d’amplitude par octave
 * @param lacunarity augmentation de fréquence par octave
 */
export function fbmNoise(
  x: number,
  y: number,
  octaves: number = 4,
  persistence: number = 0.5,
  lacunarity: number = 2.0
): number {
  let value = 0;
  let amplitude = 1;
  let frequency = 1;
  let max = 0;

  for (let i = 0; i < octaves; i++) {
    value += noise2D(x * frequency, y * frequency) * amplitude;
    max += amplitude;
    amplitude *= persistence;
    frequency *= lacunarity;
  }

  return value / max; // normalisé entre -1 et 1
}
