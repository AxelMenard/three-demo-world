// src/constants/biomes.ts
import * as THREE from 'three';

export const BIOME_COLORS = {
  sand: new THREE.Color(0xf4e2b0),
  grass: new THREE.Color(0x228b22),
  rock: new THREE.Color(0x888888),
  snow: new THREE.Color(0xffffff),
};

export const BIOME_THRESHOLDS = {
  sand: 5.2, // juste un peu au-dessus du seaLevel
  grass: 7.0,
  rock: 10.0,
  snow: 13.0,
};
