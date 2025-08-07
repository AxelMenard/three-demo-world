import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import GUI from 'lil-gui';
import { generateTerrain } from './terrain/terrain';
import { createWaterShader } from './shaders/WaterShader';
import { addTreesOnTerrain } from './terrain/tree'; // au lieu de addTreesOnTerrain

let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let terrain: THREE.Mesh;
let water: THREE.Mesh;

const params = {
  preset: 'plaines',
  scale: 0.02,
  amplitude: 20,
  exponent: 1.3,
  seaLevel: 5, // ou même 5 selon ton amplitude moyenne
  snowLevel: 0.8,
};

const presets: Record<string, { scale: number; amplitude: number; exponent: number }> = {
  plaines: { scale: 0.03, amplitude: 10, exponent: 2 },
  preset2: { scale: 0.02, amplitude: 20, exponent: 1.3 },
  archipel: { scale: 0.15, amplitude: 6, exponent: 0.8 },
};

init();

function init() {
  // Scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);

  // Camera
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 30, 60);

  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);

  // Controls
  controls = new OrbitControls(camera, renderer.domElement);

  // Light
  const light = new THREE.DirectionalLight(0xffffff, 1);
  light.position.set(10, 20, 10);
  scene.add(light);

  // Terrain initial
  terrain = generateTerrain(params);
  scene.add(terrain);

  // Tree generation
  terrain.updateMatrixWorld(true); // <-- ajoute ceci juste avant de créer l’arbre
  const tree = addTreesOnTerrain(terrain, params, 300, 7, 25);
  scene.add(tree);

  const heightTexture = (terrain as any).heightTexture;
  // Water initial
  const waterGeo = new THREE.PlaneGeometry(300, 300, 1, 1);
  const waterMat = createWaterShader(heightTexture, params.seaLevel);
  water = new THREE.Mesh(waterGeo, waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = params.seaLevel - 0.1;
  scene.add(water);

  // GUI
  const gui = new GUI();
  gui.add(params, 'preset', Object.keys(presets)).onChange((value: string) => {
    Object.assign(params, presets[value]);
    regenerateTerrain();
  });
  gui.add(params, 'scale', 0.01, 0.2, 0.01).onChange(regenerateTerrain);
  gui.add(params, 'amplitude', 1, 20, 1).onChange(regenerateTerrain);
  gui.add(params, 'exponent', 0.5, 2, 0.1).onChange(regenerateTerrain);
  gui.add(params, 'seaLevel', 0, 10, 0.1).onChange(regenerateTerrain);
  gui.add(params, 'snowLevel', 0.5, 1.0, 0.01).onChange(regenerateTerrain);
  // Resize dynamique
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  animate();
}

function regenerateTerrain() {
  scene.remove(terrain);
  terrain.geometry.dispose();
  if (Array.isArray(terrain.material)) {
    terrain.material.forEach((m) => m.dispose());
  } else {
    terrain.material.dispose();
  }
  terrain = generateTerrain(params);
  scene.add(terrain);

  updateWaterUniforms();
}

function updateWaterUniforms() {
  const heightTexture = (terrain as any).heightTexture;
  (water.material as any).uniforms.uHeightMap.value = heightTexture;
  (water.material as any).uniforms.uSeaLevel.value = params.seaLevel;
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();

  if (
    water &&
    water.material &&
    (water.material as any).uniforms &&
    (water.material as any).uniforms.uTime
  ) {
    (water.material as any).uniforms.uTime.value += 0.02;
  }

  renderer.render(scene, camera);
}
