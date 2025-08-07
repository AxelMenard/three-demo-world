import * as THREE from 'three';
import type { TerrainParams } from './terrain';

export function addTreesOnTerrain(
  terrain: THREE.Mesh,
  params: TerrainParams,
  maxTrees = 200,
  forestCount = 5, // Nombre de forêts
  forestRadius = 30 // Rayon de chaque forêt
): THREE.Group {
  const treePositions: THREE.Vector3[] = [];
  const dummy = new THREE.Object3D();

  const raycaster = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);

  const terrainSize = 300;

  // 1. Générer les centres de forêt aléatoires
  const forestCenters: THREE.Vector3[] = [];
  for (let i = 0; i < forestCount; i++) {
    const cx = Math.random() * terrainSize - terrainSize / 2;
    const cz = Math.random() * terrainSize - terrainSize / 2;
    // On projette le centre sur le terrain (hauteur correcte)
    raycaster.set(new THREE.Vector3(cx, 200, cz), down);
    const intersect = raycaster.intersectObject(terrain);
    if (intersect.length > 0) {
      const point = intersect[0].point;
      if (point.y > params.seaLevel + 0.3) {
        forestCenters.push(point);
      } else {
        i--; // recommencer ce centre, il est sous l'eau
      }
    } else {
      i--; // recommencer si pas d'intersection
    }
  }

  // 2. Pour chaque centre, générer plusieurs arbres autour (distribution gaussienne)
  const maxAttempts = maxTrees * 10;
  let attempts = 0;

  while (treePositions.length < maxTrees && attempts < maxAttempts) {
    for (const center of forestCenters) {
      // position autour du centre avec distribution gaussienne (box-muller)
      const offsetX = gaussianRandom() * forestRadius;
      const offsetZ = gaussianRandom() * forestRadius;

      const x = center.x + offsetX;
      const z = center.z + offsetZ;

      if (
        x < -terrainSize / 2 ||
        x > terrainSize / 2 ||
        z < -terrainSize / 2 ||
        z > terrainSize / 2
      ) {
        attempts++;
        continue; // hors terrain
      }

      raycaster.set(new THREE.Vector3(x, 200, z), down);
      const intersects = raycaster.intersectObject(terrain);

      if (intersects.length > 0) {
        const point = intersects[0].point;
        if (point.y > params.seaLevel + 0.3) {
          // Évite trop d'arbres trop proches (min distance 1.5)
          if (!isTooClose(point, treePositions, 1.5)) {
            treePositions.push(point);
            if (treePositions.length >= maxTrees) break;
          }
        }
      }
      attempts++;
      if (attempts >= maxAttempts) break;
    }
  }

  // 3. Créer les meshes d’arbres

  // Tronc
  const trunkGeom = new THREE.CylinderGeometry(0.1, 0.1, 1, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
  const trunkMesh = new THREE.InstancedMesh(trunkGeom, trunkMat, treePositions.length);

  // Feuilles
  const leavesGeom = new THREE.ConeGeometry(0.5, 1.5, 8);
  const leavesMat = new THREE.MeshStandardMaterial({ color: 0x228b22 });
  const leavesMesh = new THREE.InstancedMesh(leavesGeom, leavesMat, treePositions.length);

  for (let i = 0; i < treePositions.length; i++) {
    const pos = treePositions[i];

    const trunkHeight = THREE.MathUtils.randFloat(0.8, 1.5);
    const trunkScale = new THREE.Vector3(1, trunkHeight, 1);

    const leavesHeight = THREE.MathUtils.randFloat(1.2, 2.5);
    const leavesScale = new THREE.Vector3(
      THREE.MathUtils.randFloat(0.7, 1.3),
      leavesHeight,
      THREE.MathUtils.randFloat(0.7, 1.3)
    );

    // Tronc
    dummy.position.set(pos.x, pos.y + trunkHeight / 2, pos.z);
    dummy.scale.copy(trunkScale);
    dummy.rotation.y = Math.random() * Math.PI * 2;
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);

    // Feuilles
    dummy.position.set(pos.x, pos.y + trunkHeight + leavesHeight / 2, pos.z);
    dummy.scale.copy(leavesScale);
    dummy.rotation.y = Math.random() * Math.PI * 2;
    dummy.updateMatrix();
    leavesMesh.setMatrixAt(i, dummy.matrix);
  }

  trunkMesh.instanceMatrix.needsUpdate = true;
  leavesMesh.instanceMatrix.needsUpdate = true;

  const group = new THREE.Group();
  group.add(trunkMesh);
  group.add(leavesMesh);

  return group;
}

/**
 * Génère une valeur aléatoire suivant une loi normale (moy=0, std=1)
 * Utilisation de la méthode Box-Muller
 */
function gaussianRandom(): number {
  let u = 0,
    v = 0;
  while (u === 0) u = Math.random(); // évite 0
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * Vérifie si un point est trop proche de la liste d'autres points.
 * @param p Le point à vérifier
 * @param points Liste des points déjà placés
 * @param minDist Distance minimale autorisée
 * @returns true si un point est trop proche
 */
function isTooClose(p: THREE.Vector3, points: THREE.Vector3[], minDist: number): boolean {
  for (const pt of points) {
    if (pt.distanceToSquared(p) < minDist * minDist) {
      return true;
    }
  }
  return false;
}
