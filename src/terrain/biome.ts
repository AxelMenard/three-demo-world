import { createNoise2D } from 'simplex-noise';

const biomeNoise = createNoise2D();

/**
 * Génère un masque de biome à basse fréquence.
 * Cela permet de définir des zones de montagnes, plaines, etc.
 *
 * @param x Coordonnée X normalisée (par exemple : position * scale global)
 * @param Z Coordonnée Z normalisée
 * @returns Valeur entre 0 et 1
 */
export function generateBiomeMask(x: number, z: number): number {
  const raw = biomeNoise(x * 0.3, z * 0.3); // Fréquence plus basse = grandes zones
  return Math.max(0, Math.min(1, ((raw + 1) / 2) * 0.8)); // compresse vers le bas
}
