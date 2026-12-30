// @ts-nocheck
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type ViewerHandle = {
  setLayer: (layer: string) => void;
  onPick: (cb: (name: string) => void) => void;
  dispose: () => void;
  groupNames: string[];
};

const SYSTEM_MATCH: Record<string, RegExp> = {
  bones: /bone|skelet|osseous|femur|tibia|humer|vertebr|rib|skull|mandib|pelv|scapul|clavicul|patell|fibul|radius|ulna|carp|tars|phalang|stern|sacrum|coccyx/i,
  muscles: /muscle|muscul|tendon|aponeuro|diaphragm|deltoid|biceps|triceps|quadric|gastrocnem|pector|latissim|trapez/i,
  nerves: /nerve|nerv|plexus|gangli|spinal cord|brain|encephal/i,
  vessels: /arter|vein|vascul|venous|capillar|lymph|heart|aorta|vena/i,
};

export async function mountBody(
  container: HTMLElement,
  url: string,
  onProgress?: (pct: number) => void,
): Promise<ViewerHandle> {
  const w = container.clientWidth || 320;
  const h = container.clientHeight || 460;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, w / h, 0.1, 5000);
  camera.position.set(0, 40, 320);

  scene.add(new THREE.HemisphereLight(0xdff6f2, 0x0a1416, 1.15));
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(120, 200, 240);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x2ed9c3, 1.1);
  rim.position.set(-180, 60, -160);
  scene.add(rim);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 120;
  controls.maxDistance = dist * 2.2;

  const draco = new DRACOLoader();
  draco.setDecoderPath('./draco/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);

  const gltf = await new Promise<any>((resolve, reject) => {
    loader.load(
      url,
      resolve,
      (e) => {
        if (onProgress && e.total) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
      },
      reject,
    );
  });

  const root = gltf.scene;
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  root.position.sub(centre);
  const maxDim = Math.max(size.x, size.y, size.z);
  const scale = 240 / maxDim;
  root.scale.setScalar(scale);
  scene.add(root);

  const fittedH = maxDim * scale;
  const dist = (fittedH / 2) / Math.tan((camera.fov * Math.PI) / 360) * 1.18;
  camera.position.set(0, 0, dist);
  controls.target.set(0, 0, 0);
  controls.update();

  const groups: string[] = [];
  const meshes: { mesh: THREE.Mesh; system: string }[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    groups.push(m.name);
    let system = 'other';
    for (const [key2, re] of Object.entries(SYSTEM_MATCH)) {
      if (re.test(m.name)) { system = key2; break; }
    }
    meshes.push({ mesh: m, system });
    m.material = new THREE.MeshStandardMaterial({
      color: 0xd7e3e4, roughness: 0.62, metalness: 0.06,
      transparent: true, opacity: 1,
      emissive: new THREE.Color(0x000000),
    });
  });

  const COLOURS: Record<string, number> = {
    bones: 0xdce4e5, muscles: 0x9bf2a0, nerves: 0x2ed9c3, vessels: 0x2ed9c3, other: 0x9aa5a8,
  };

  function setLayer(layer: string) {
    for (const { mesh, system } of meshes) {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const visible = layer === 'skin' ? true : system === layer || (system === 'other' && layer === 'skin');
      mesh.visible = visible;
      if (visible) mat.color.setHex(COLOURS[system] ?? 0x9aa5a8);
    }
  }

  let pickCb: ((name: string) => void) | null = null;
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  renderer.domElement.addEventListener('pointerdown', (ev) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(pointer, camera);
    const hits = ray.intersectObjects(meshes.filter((m) => m.mesh.visible).map((m) => m.mesh), false);
    if (hits.length && pickCb) pickCb(hits[0].object.name || 'structure');
  });

  let raf = 0;
  const tick = () => {
    controls.update();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  tick();

  const onResize = () => {
    const w2 = container.clientWidth || w;
    const h2 = container.clientHeight || h;
    renderer.setSize(w2, h2);
    camera.aspect = w2 / h2;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', onResize);

  setLayer('skin');

  return {
    setLayer,
    onPick: (cb) => { pickCb = cb; },
    dispose: () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      draco.dispose();
      renderer.dispose();
      container.innerHTML = '';
    },
    groupNames: groups,
  };
}
