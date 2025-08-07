import * as THREE from 'three';
import { generateTerrain } from './terrain';
import { addTreesOnTerrain } from './tree';
import type { TerrainParams } from './terrain';

type ChunkKey = string;

function getChunkKey(cx: number, cz: number): ChunkKey {
  return `${cx}_${cz}`;
}

export class ChunkManager {
  scene: THREE.Scene;
  params: TerrainParams;
  chunkSize: number;
  viewDistance: number;

  loadedChunks: Map<ChunkKey, THREE.Group> = new Map();

  constructor(scene: THREE.Scene, params: TerrainParams, chunkSize = 300, viewDistance = 2) {
    this.scene = scene;
    this.params = params;
    this.chunkSize = chunkSize;
    this.viewDistance = viewDistance;
  }

  update(cameraPosition: THREE.Vector3) {
    const currentChunkX = Math.floor(cameraPosition.x / this.chunkSize);
    const currentChunkZ = Math.floor(cameraPosition.z / this.chunkSize);

    // Charger chunks autour
    for (let x = currentChunkX - this.viewDistance; x <= currentChunkX + this.viewDistance; x++) {
      for (let z = currentChunkZ - this.viewDistance; z <= currentChunkZ + this.viewDistance; z++) {
        const key = getChunkKey(x, z);
        if (!this.loadedChunks.has(key)) {
          const chunkGroup = this.generateChunk(x, z);
          this.scene.add(chunkGroup);
          this.loadedChunks.set(key, chunkGroup);
        }
      }
    }

    // Décharger chunks trop loin
    for (const [key, group] of this.loadedChunks) {
      const [cx, cz] = key.split('_').map(Number);
      if (
        Math.abs(cx - currentChunkX) > this.viewDistance ||
        Math.abs(cz - currentChunkZ) > this.viewDistance
      ) {
        this.scene.remove(group);
        this.disposeGroup(group);
        this.loadedChunks.delete(key);
      }
    }
  }

  generateChunk(cx: number, cz: number): THREE.Group {
    // Calcule la position du chunk en world space
    const offsetX = cx * this.chunkSize;
    const offsetZ = cz * this.chunkSize;

    // Génère le terrain pour ce chunk
    const terrain = generateTerrain({
      ...this.params,
      offsetX,
      offsetZ,
      size: this.chunkSize,
    });

    // On déplace le terrain pour qu'il soit positionné correctement
    terrain.position.set(offsetX, 0, offsetZ);

    // Génère les arbres sur ce terrain
    const trees = addTreesOnTerrain(terrain, this.params, 50);

    const group = new THREE.Group();
    group.add(terrain);
    group.add(trees);

    return group;
  }

  disposeGroup(group: THREE.Group) {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }
}
