import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mat, rng, labelTexture } from './lowpoly.js';
import { G, Box } from './parts.jsx';

export const HORIZON = '#ffe3bd';

/* ---------- 天空：漸層球 + 暖陽 ---------- */
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  fog: false,
  uniforms: {
    top: { value: new THREE.Color('#3f8fe3') },
    mid: { value: new THREE.Color('#8fcdf6') },
    horizon: { value: new THREE.Color(HORIZON) },
    below: { value: new THREE.Color('#fbf6ef') },
  },
  vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 below; varying vec3 vDir;
    void main(){ float h = vDir.y; vec3 c = mix(horizon, mid, smoothstep(0.0, 0.22, h)); c = mix(c, top, smoothstep(0.22, 0.75, h));
      c = mix(below, c, smoothstep(-0.12, 0.0, h)); gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
});

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,250,220,1)');
  g.addColorStop(0.25, 'rgba(255,236,170,0.75)');
  g.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const SUN_DIR = new THREE.Vector3(0.55, 0.62, 0.56).normalize();

export function Sky() {
  const glow = useMemo(glowTexture, []);
  const sunPos = SUN_DIR.clone().multiplyScalar(520);
  return (
    <group>
      <mesh material={skyMat} renderOrder={-1}>
        <sphereGeometry args={[700, 32, 16]} />
      </mesh>
      <sprite position={sunPos} scale={[190, 190, 1]}>
        <spriteMaterial map={glow} fog={false} transparent depthWrite={false} toneMapped={false} />
      </sprite>
      <mesh position={sunPos}>
        <icosahedronGeometry args={[16, 1]} />
        <meshBasicMaterial color="#fff7d6" fog={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/* ---------- 雲海：大量低多邊形雲朵，緩緩飄動 ---------- */
const cloudMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#aebbd0', flatShading: true });
export function CloudSea({ count = 240, reduced }) {
  const ref = useRef();
  const items = useMemo(() => {
    const r = rng(42);
    return Array.from({ length: count }, () => ({
      x: -150 + r() * 300,
      y: -17.5 + r() * 2.6,
      z: -130 + r() * 280,
      sx: 6 + r() * 7,
      sy: 1.8 + r() * 2,
      sz: 5 + r() * 6,
      rot: r() * Math.PI,
      v: 0.6 + r() * 0.8,
    }));
  }, [count]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const write = () => {
    items.forEach((c, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), c.rot);
      m.compose(new THREE.Vector3(c.x, c.y, c.z), q, new THREE.Vector3(c.sx, c.sy, c.sz));
      ref.current.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  };
  useLayoutEffect(write, [items]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame((_, dt) => {
    if (reduced) return;
    for (const c of items) {
      c.x += c.v * Math.min(dt, 0.1);
      if (c.x > 150) c.x -= 300;
    }
    write();
  });
  return (
    <group>
      <instancedMesh ref={ref} args={[G.ico1, cloudMat, count]} frustumCulled={false} userData={{ noShadow: true }} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -17.4, 0]} userData={{ noShadow: true }}>
        <planeGeometry args={[1400, 1400]} />
        <meshBasicMaterial color="#eef4fb" />
      </mesh>
    </group>
  );
}

/* ---------- 可以穿過的雲團：列車與鏡頭會從中間穿過去 ---------- */
const puffMat = new THREE.MeshLambertMaterial({
  color: '#ffffff',
  emissive: '#b9c5d8',
  flatShading: true,
  transparent: true,
  opacity: 0.82,
  side: THREE.DoubleSide,
  depthWrite: false,
});

export function PassClouds({ centers }) {
  const ref = useRef();
  const puffs = useMemo(() => {
    const r = rng(9);
    const out = [];
    centers.forEach(([cx, cy, cz, spread = 3]) => {
      for (let i = 0; i < 7; i++) {
        const a = r() * Math.PI * 2;
        const d = r() * spread;
        out.push({
          p: new THREE.Vector3(cx + Math.cos(a) * d, cy + (r() - 0.4) * spread * 0.5, cz + Math.sin(a) * d),
          s: new THREE.Vector3(1.6 + r() * 2.2, 1 + r() * 1.2, 1.6 + r() * 2.2).multiplyScalar(spread / 3),
          ph: r() * 6,
        });
      }
    });
    return out;
  }, [centers]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    puffs.forEach((c, i) => {
      m.compose(c.p, new THREE.Quaternion(), c.s);
      ref.current.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [puffs]);
  return <instancedMesh ref={ref} args={[G.ico1, puffMat, puffs.length]} frustumCulled={false} renderOrder={2} userData={{ noShadow: true }} />;
}

/* ---------- 飛行船：在島嶼之間繞行 ---------- */
function Airship({ color = '#ff8a5c', banner, shipRef }) {
  const bannerTex = useMemo(
    () => (banner ? labelTexture(banner, { bg: '#ffffff', fg: '#e2493b', size: 64, border: '#ffd447' }) : null),
    [banner],
  );
  const prop = useRef();
  useFrame((_, dt) => {
    if (prop.current) prop.current.rotation.z += dt * 12;
  });
  return (
    <group ref={shipRef}>
      <mesh geometry={G.ico1} material={mat(color)} scale={[1.4, 1.4, 3.2]} position={[0, 1.6, 0]} />
      <mesh geometry={G.ico1} material={mat('#ffffff')} scale={[1.42, 0.25, 3.1]} position={[0, 1.6, 0]} />
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((r) => (
        <group key={r} rotation={[0, 0, r]} position={[0, 1.6, -2.7]}>
          <Box s={[0.08, 1.1, 0.9]} color="#ffd447" position={[0, 0.85, 0]} />
        </group>
      ))}
      <Box s={[0.7, 0.45, 1.5]} color="#7a4b2a" position={[0, 0, 0]} />
      <Box s={[0.72, 0.18, 1.2]} color="#9fdcff" position={[0, 0.06, 0.05]} />
      {[-0.6, 0.6].map((x) => (
        <Box key={x} s={[0.04, 1.0, 0.04]} color="#5a4636" position={[x * 0.6, 0.7, 0]} />
      ))}
      <group ref={prop} position={[0, 0.05, -0.85]}>
        <Box s={[0.08, 0.9, 0.06]} color="#2b2f3a" />
      </group>
      {bannerTex && (
        <group position={[0, 0.9, -3.4 - bannerTex.aspect * 0.55]}>
          <mesh geometry={G.plane} rotation={[0, Math.PI / 2, 0]} scale={[bannerTex.aspect * 1.1, 1.1, 1]}>
            <meshBasicMaterial map={bannerTex.tex} side={THREE.FrontSide} toneMapped={false} />
          </mesh>
          <mesh geometry={G.plane} rotation={[0, -Math.PI / 2, 0]} scale={[bannerTex.aspect * 1.1, 1.1, 1]}>
            <meshBasicMaterial map={bannerTex.tex} side={THREE.FrontSide} toneMapped={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}

const SHIPS = [
  { color: '#ff8a5c', cx: -10, cz: 4, rx: 58, rz: 40, y: 15, speed: 0.05, phase: 0, banner: '歡迎一年級新同學' },
  { color: '#6cc3ff', cx: 0, cz: 0, rx: 44, rz: 52, y: 22, speed: -0.04, phase: 2 },
  { color: '#b18cff', cx: 6, cz: 2, rx: 72, rz: 30, y: 9, speed: 0.035, phase: 4 },
];

export function Airships({ reduced }) {
  const refs = [useRef(), useRef(), useRef()];
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const pos = (s, t) => tmp.set(s.cx + Math.cos(t) * s.rx, s.y + Math.sin(t * 3) * 0.8, s.cz + Math.sin(t) * s.rz);
  useFrame(({ clock }) => {
    const time = reduced ? 0 : clock.elapsedTime;
    SHIPS.forEach((s, i) => {
      const g = refs[i].current;
      if (!g) return;
      const t = s.phase + time * s.speed;
      g.position.copy(pos(s, t));
      g.lookAt(pos(s, t + Math.sign(s.speed) * 0.02));
    });
  });
  return SHIPS.map((s, i) => <Airship key={i} color={s.color} banner={s.banner} shipRef={refs[i]} />);
}
