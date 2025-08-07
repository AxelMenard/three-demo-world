import * as THREE from 'three';

export function createWaterShader(heightTexture: THREE.Texture, seaLevel: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSeaLevel: { value: seaLevel },
      uHeightMap: { value: heightTexture },
      uOpacity: { value: 0.7 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uSeaLevel;
      uniform sampler2D uHeightMap;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        float terrainHeight = texture2D(uHeightMap, vUv).r;
        if (terrainHeight > uSeaLevel) discard;

        float wave = sin(10.0 * vUv.x + uTime) * 0.02
                   + sin(15.0 * vUv.y + uTime * 1.2) * 0.02
                   + sin(30.0 * vUv.x + uTime * 0.5) * 0.01;

        vec3 waterColor = vec3(0.1, 0.3, 0.6) + wave * 0.5;
        gl_FragColor = vec4(waterColor, uOpacity);
      }
    `,
    transparent: true,
  });
}
