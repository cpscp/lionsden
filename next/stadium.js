// Lion's Den Next — Estádio José Alvalade (modelo procedimental, não oficial)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const PITCH_W = 105, PITCH_H = 68;

function roundRect(w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}
function ring(w, h, r, t) {
  const s = roundRect(w + t * 2, h + t * 2, r + t);
  s.holes.push(roundRect(w, h, r));
  return new THREE.ShapeGeometry(s, 24);
}
// ponto ao longo do perímetro de um retângulo arredondado (u em 0..1)
function perimeterPoint(w, h, r, u) {
  const sw = w - 2 * r, sh = h - 2 * r, arc = Math.PI * r / 2;
  const L = 2 * sw + 2 * sh + 4 * arc;
  let d = u * L;
  const segs = [
    ['l', sw, [-sw / 2, -h / 2], [1, 0]], ['a', arc, [sw / 2, -sh / 2], -Math.PI / 2],
    ['l', sh, [w / 2, -sh / 2], [0, 1]], ['a', arc, [sw / 2, sh / 2], 0],
    ['l', sw, [sw / 2, h / 2], [-1, 0]], ['a', arc, [-sw / 2, sh / 2], Math.PI / 2],
    ['l', sh, [-w / 2, sh / 2], [0, -1]], ['a', arc, [-sw / 2, -sh / 2], Math.PI],
  ];
  for (const [k, len, p, dir] of segs) {
    if (d <= len) {
      if (k === 'l') return { x: p[0] + dir[0] * d, z: p[1] + dir[1] * d, ang: -Math.atan2(dir[1], dir[0]) };
      const a = dir + d / r;
      return { x: p[0] + Math.cos(a) * r, z: p[1] + Math.sin(a) * r, ang: -Math.atan2(Math.cos(a), -Math.sin(a)) };
    }
    d -= len;
  }
  return { x: 0, z: 0, ang: 0 };
}
function pitchTexture() {
  const c = document.createElement('canvas'); c.width = 1050; c.height = 680; const x = c.getContext('2d');
  for (let i = 0; i < 14; i++) { x.fillStyle = i % 2 ? '#1f7a3e' : '#22863f'; x.fillRect(i * 75, 0, 75, 680); }
  x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 4;
  x.strokeRect(10, 10, 1030, 660); x.beginPath(); x.moveTo(525, 10); x.lineTo(525, 670); x.stroke();
  x.beginPath(); x.arc(525, 340, 91.5, 0, Math.PI * 2); x.stroke();
  [[10, 1], [1040, -1]].forEach(([gx, s]) => {
    x.strokeRect(s > 0 ? gx : gx - 165, 340 - 201.6, 165, 403.2);
    x.strokeRect(s > 0 ? gx : gx - 55, 340 - 91.6, 55, 183.2);
    x.beginPath(); x.arc(gx + s * 110, 340, 91.5, s > 0 ? -0.93 : Math.PI - 0.93, s > 0 ? 0.93 : Math.PI + 0.93); x.stroke();
  });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function facadeTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d');
  const cols = ['#0b8a4a', '#16a85a', '#f2d64b', '#ffffff', '#0d6e3c', '#c9e86b', '#2fbf71'];
  for (let i = 0; i < 128; i++) for (let j = 0; j < 16; j++) { x.fillStyle = cols[(i * 7 + j * 3 + ((i * j) % 5)) % cols.length]; x.fillRect(i * 8, j * 8, 7.4, 7.4); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function boardTexture(lines) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#020806'; x.fillRect(0, 0, 512, 256);
  x.strokeStyle = '#1df2a0'; x.lineWidth = 6; x.strokeRect(6, 6, 500, 244);
  x.fillStyle = '#1df2a0'; x.font = '700 30px "Space Grotesk", sans-serif'; x.textAlign = 'center'; x.fillText(lines[0], 256, 70);
  x.fillStyle = '#ffffff'; x.font = '700 44px "Space Grotesk", sans-serif'; x.fillText(lines[1], 256, 140);
  x.fillStyle = '#b9d4c8'; x.font = '500 26px Inter, sans-serif'; x.fillText(lines[2] || '', 256, 200);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function mount(host) {
  if (!host) return;
  host.querySelector('.ld')?.remove();
  const W = () => host.clientWidth, H = () => host.clientHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(W(), H());
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const dayBg = new THREE.Color('#9fd0e8'), nightBg = new THREE.Color('#02070a');
  scene.background = nightBg.clone(); scene.fog = new THREE.Fog(nightBg, 400, 1100);
  const camera = new THREE.PerspectiveCamera(45, W() / H(), 0.5, 2000);
  camera.position.set(0, 260, 320);

  const hemi = new THREE.HemisphereLight(0xcfe9ff, 0x0b2a1e, 0.55); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 0.4); sun.position.set(120, 200, 80); scene.add(sun);

  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200, near: 1, far: 800 }); sun.position.set(160, 260, 120);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(900, 64), new THREE.MeshStandardMaterial({ color: 0x24302a, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.3; ground.receiveShadow = true; scene.add(ground);
  const lights = new THREE.Group(); scene.add(lights);
  const rimMat = { emissiveIntensity: 0 };
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(.3, 'rgba(200,255,230,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const addFloodlights = (w, h, y) => {
    for (let i = 0; i < 32; i++) { const p = perimeterPoint(w, h, 18, i / 32); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.set(10, 10, 1); s.position.set(p.x, y, p.z); lights.add(s); }
    const pl = new THREE.PointLight(0xe8fff4, 2.2, 0, 0); pl.position.set(0, y + 60, 0); lights.add(pl);
  };
  const loader = new GLTFLoader();
  loader.load('../assets/alvalade.glb', g => {
    const m = g.scene; const box = new THREE.Box3().setFromObject(m); const size = box.getSize(new THREE.Vector3()); const c = box.getCenter(new THREE.Vector3());
    const k = 235 / Math.max(size.x, size.z); m.scale.setScalar(k); m.position.set(-c.x * k, -box.min.y * k, -c.z * k);
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) { o.material.envMapIntensity = 0.9; } } });
    scene.add(m);
    const b2 = new THREE.Box3().setFromObject(m), s2 = b2.getSize(new THREE.Vector3());
    addFloodlights(s2.x * 0.78, s2.z * 0.78, s2.y * 0.95);
    host.querySelector('.ld')?.remove();
  }, undefined, () => { buildProcedural(); });
  const buildProcedural = () => {
  // chão exterior

    // relvado
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(PITCH_W + 10, PITCH_H + 10), new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 0.9 }));
    pitch.rotation.x = -Math.PI / 2; scene.add(pitch);
    // balizas
    const postMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x333333 });
    [-1, 1].forEach(s => {
      const g = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 7.32), postMat); bar.position.set(0, 2.44, 0); g.add(bar);
      [-3.66, 3.66].forEach(z => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.44, 0.25), postMat); p.position.set(0, 1.22, z); g.add(p); });
      g.position.x = s * (PITCH_W / 2); scene.add(g);
    });

    // bancadas: dois anéis com degraus e cadeiras multicolores (instanced)
    const seatCols = [0x0f9d58, 0x14b866, 0xf2d64b, 0xffffff, 0x0b7a43, 0xc9e86b, 0x22c37a].map(c => new THREE.Color(c));
    const concrete = new THREE.MeshStandardMaterial({ color: 0x5a6660, roughness: 0.95, side: THREE.DoubleSide });
    const tiers = [{ base: 0, rows: 16, start: 9, rise: 0.75, depth: 0.85 }, { base: 18, rows: 18, start: 26, rise: 0.95, depth: 0.85 }];
    const seatGeo = new THREE.BoxGeometry(0.75, 0.55, 0.6);
    const seatMat = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.05 });
    let total = 0; const placements = [];
    tiers.forEach(t => {
      for (let r = 0; r < t.rows; r++) {
        const off = t.start + r * t.depth, y = t.base + 1 + r * t.rise;
        const w = PITCH_W + off * 2, h = PITCH_H + off * 2, rad = 14 + off * 0.6;
        const slab = new THREE.Mesh(ring(w, h, rad, t.depth + 0.05), concrete); slab.rotation.x = -Math.PI / 2; slab.position.y = y - 0.3; scene.add(slab);
        const perim = 2 * (w + h) - (8 - 2 * Math.PI) * rad, n = Math.floor(perim / 1.1);
        for (let i = 0; i < n; i++) { placements.push([w, h, rad, i / n, y, r, t]); }
        total += n;
      }
    });
    const seats = new THREE.InstancedMesh(seatGeo, seatMat, total);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    placements.forEach(([w, h, rad, u, y, r], i) => {
      const p = perimeterPoint(w, h, rad, u);
      q.setFromAxisAngle(up, p.ang); v.set(p.x, y, p.z); m4.compose(v, q, one); seats.setMatrixAt(i, m4);
      const k = Math.floor((Math.sin(u * 90 + r * 1.7) + Math.sin(u * 37 - r * 0.6) + 2) * 1.75) % seatCols.length;
      seats.setColorAt(i, seatCols[k]);
    });
    seats.instanceMatrix.needsUpdate = true; seats.instanceColor.needsUpdate = true; scene.add(seats);

    // camarotes entre anéis
    const boxRing = new THREE.Mesh(ring(PITCH_W + 2 * 23, PITCH_H + 2 * 23, 14 + 23 * 0.6, 3), new THREE.MeshStandardMaterial({ color: 0x0a1c15, emissive: 0x0b3a26, emissiveIntensity: 0.6, side: THREE.DoubleSide }));
    boxRing.rotation.x = -Math.PI / 2; boxRing.position.y = 16.5; scene.add(boxRing);

    // fachada em azulejo colorido
    const outer = 26 + 18 * 0.85 + 4;
    const facShape = roundRect(PITCH_W + outer * 2, PITCH_H + outer * 2, 14 + outer * 0.6);
    const facPts = facShape.getSpacedPoints(220).map(p => new THREE.Vector2(p.x, p.y));
    const facGeo = new THREE.BufferGeometry();
    const pos = [], uv = [], idx = [];
    facPts.forEach((p, i) => { pos.push(p.x, 0, p.y, p.x, 37, p.y); uv.push(i / facPts.length, 0, i / facPts.length, 1); if (i < facPts.length - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    facGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); facGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); facGeo.setIndex(idx); facGeo.computeVertexNormals();
    const facade = new THREE.Mesh(facGeo, new THREE.MeshStandardMaterial({ map: facadeTexture(), side: THREE.DoubleSide, roughness: 0.7 }));
    scene.add(facade);

    // cobertura translúcida + mastros
    const roof = new THREE.Mesh(ring(PITCH_W + 2 * 14, PITCH_H + 2 * 14, 14 + 14 * 0.6, outer - 14 + 2), new THREE.MeshStandardMaterial({ color: 0xdff5ea, transparent: true, opacity: 0.22, side: THREE.DoubleSide, roughness: 0.3, metalness: 0.2 }));
    roof.rotation.x = -Math.PI / 2; roof.position.y = 40; scene.add(roof);
    rimMat.ref = new THREE.MeshStandardMaterial({ color: 0x1df2a0, emissive: 0x1df2a0, emissiveIntensity: 0.9 });
    const rim = new THREE.Mesh(ring(PITCH_W + 2 * 14, PITCH_H + 2 * 14, 14 + 14 * 0.6, 0.6), rimMat.ref); rim.rotation.x = -Math.PI / 2; rim.position.y = 40.1; scene.add(rim);
    const mastMat = new THREE.MeshStandardMaterial({ color: 0xf2d64b, metalness: 0.4, roughness: 0.4 });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 70, 12), mastMat);
      m.position.set(sx * (PITCH_W / 2 + outer - 8), 35, sz * (PITCH_H / 2 + outer - 8)); scene.add(m);
    });

    // ecrãs gigantes com o próximo jogo
    const nx = window.nextMatch?.();
    const lines = nx ? ['PRÓXIMO JOGO', `${(nx.home?.name || '').toUpperCase().slice(0, 12)} × ${(nx.away?.name || '').toUpperCase().slice(0, 12)}`, new Date(nx.date * 1000).toLocaleString('pt-PT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })] : ["LION'S DEN", 'SPORTING CP', 'Estádio José Alvalade'];
    const boardMat = new THREE.MeshBasicMaterial({ map: boardTexture(lines) });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.PlaneGeometry(26, 13), boardMat); b.position.set(s * (PITCH_W / 2 + 30), 30, s * (PITCH_H / 2 + 22)); b.lookAt(0, 12, 0); scene.add(b); });

    // projetores (noite)
    for (let i = 0; i < 28; i++) {
      const p = perimeterPoint(PITCH_W + 30, PITCH_H + 30, 14 + 15 * 0.6, i / 28);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.set(9, 9, 1); s.position.set(p.x, 39, p.z); lights.add(s);
    }
    const spot = new THREE.PointLight(0xe8fff4, 1.8, 0, 0); spot.position.set(0, 120, 0); lights.add(spot);
    const spot2 = new THREE.SpotLight(0xffffff, 3, 0, Math.PI / 3, 0.5, 0); spot2.position.set(0, 90, 0); spot2.target = pitch; lights.add(spot2);

  };
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.target.set(0, 8, 0); controls.maxPolarAngle = Math.PI * 0.47; controls.minDistance = 40; controls.maxDistance = 520;
  controls.autoRotate = true; controls.autoRotateSpeed = 0.6;

  let night = false;
  const setNight = n => {
    night = n; scene.background.copy(n ? nightBg : dayBg); scene.fog.color.copy(n ? nightBg : dayBg);
    lights.visible = n; hemi.intensity = n ? 0.35 : 0.9; sun.intensity = n ? 0.25 : 2.2; renderer.toneMappingExposure = n ? 0.9 : 1.0; if (rimMat.ref) rimMat.ref.emissiveIntensity = n ? 0.9 : 0.25;
    const b = document.getElementById('stNight'); if (b) b.textContent = n ? '☀️ Dia' : '🌙 Noite';
  };
  setNight(false);
  document.getElementById('stNight')?.addEventListener('click', () => setNight(!night));
  document.getElementById('stSpin')?.addEventListener('click', () => { controls.autoRotate = !controls.autoRotate; });
  const views = [[0, 260, 320], [0, 14, 60], [-150, 40, 0], [0, 420, 1]]; let vi = 0, fly = null;
  document.getElementById('stView')?.addEventListener('click', () => { vi = (vi + 1) % views.length; fly = { from: camera.position.clone(), to: new THREE.Vector3(...views[vi]), t: 0 }; });
  // voo de entrada
  fly = { from: new THREE.Vector3(0, 420, 520), to: new THREE.Vector3(150, 110, 190), t: 0 };

  let alive = true, last = performance.now();
  const onResize = () => { if (!host.isConnected) return; camera.aspect = W() / H(); camera.updateProjectionMatrix(); renderer.setSize(W(), H()); };
  window.addEventListener('resize', onResize);
  const loop = now => {
    if (!alive) return;
    if (!host.isConnected) { alive = false; renderer.dispose(); window.removeEventListener('resize', onResize); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (fly) { fly.t = Math.min(1, fly.t + dt / 2.2); const e = 1 - Math.pow(1 - fly.t, 3); camera.position.lerpVectors(fly.from, fly.to, e); if (fly.t >= 1) fly = null; }
    lights.children.forEach((s, i) => { if (s.isSprite) s.material.opacity = 0.85 + Math.sin(now / 300 + i) * 0.15; });
    controls.update(); renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
