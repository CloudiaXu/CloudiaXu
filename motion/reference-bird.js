import { insideBird } from './bird-sampling.js';

export async function createReferenceBird(scene, graphics) {
  const image = new Image();
  const ready = new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error('Unable to load the reference bird'));
  });
  image.src = new URL('../reference.png', import.meta.url).href;
  await ready;
  const canvas = document.createElement('canvas');
  canvas.width = 530; canvas.height = 540;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 350, 15, 530, 540, 0, 0, 530, 540);
  const pixels = ctx.getImageData(0, 0, 530, 540);
  for (let y = 0; y < 540; y++) {
    for (let x = 0; x < 530; x++) {
      const k = (y * 530 + x) * 4;
      const light = Math.max(pixels.data[k], pixels.data[k + 1], pixels.data[k + 2]);
      pixels.data[k + 3] = insideBird(x + 350, y + 15)
        ? Math.min(255, Math.max(0, (light - 6) * 10)) : 0;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new graphics.Texture(canvas);
  texture.needsUpdate = true;
  const material = new graphics.ShaderMaterial({
    uniforms: { uMap: { value: texture }, uPhase: { value: 0 }, uMotion: { value: 1 }, uReveal: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      uniform float uPhase;
      uniform float uMotion;
      void main() {
        vUv = uv;
        vec3 p = position;
        float px = 350.0 + uv.x * 530.0;
        float py = 15.0 + (1.0 - uv.y) * 540.0;
        float wing = smoothstep(585.0, 800.0, px) * (1.0 - smoothstep(235.0, 365.0, py));
        float flap = wing * 0.12 * sin(uPhase) * uMotion;
        vec2 shoulder = vec2(-5.0, 2.5);
        vec2 d = p.xy - shoulder;
        p.xy = shoulder + vec2(d.x * cos(flap) - d.y * sin(flap), d.x * sin(flap) + d.y * cos(flap));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D uMap;
      uniform float uReveal;
      void main() {
        vec4 pixel = texture2D(uMap, vUv);
        if (pixel.a < 0.01) discard;
        gl_FragColor = vec4(pixel.rgb, pixel.a * uReveal);
      }`,
    transparent: true, depthWrite: false, depthTest: false,
    blending: graphics.AdditiveBlending,
  });
  const mesh = new graphics.Mesh(new graphics.PlaneGeometry(58, 58 * 540 / 530, 48, 48), material);
  mesh.frustumCulled = false;
  scene.scene.add(mesh);
  return mesh;
}
