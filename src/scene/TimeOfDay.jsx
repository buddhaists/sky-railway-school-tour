import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { shared, beamMat, rng } from './lowpoly.js';
import { skyMat, cloudMat, puffMat, seaFloorMat } from './Atmosphere.jsx';
import { waterMat, riverMat } from './Island.jsx';

const C = (h) => new THREE.Color(h);
const V = (x, y, z) => new THREE.Vector3(x, y, z).normalize();

/** 四個時段的整體氣氛：天空、霧、光線、雲、夜間發光 */
const PRESETS = {
  dawn: {
    top: C('#7fa6e6'), mid: C('#d9c6ee'), horizon: C('#ffd9df'), below: C('#f7eef4'), fog: C('#f3dbe6'),
    hemiSky: C('#eaf0ff'), hemiGround: C('#d7b9d6'), hemi: 0.85, sun: C('#ffd6c4'), sunI: 1.15, dir: V(-0.75, 0.32, 0.45),
    cloud: C('#ffffff'), cloudEm: C('#c9bfe0'), floor: C('#f1e6f2'), water: C('#ffffff'), glow: 0.3, stars: 0.1, moon: 0, sunVis: 1,
  },
  day: {
    top: C('#3f8fe3'), mid: C('#8fcdf6'), horizon: C('#ffe3bd'), below: C('#fbf6ef'), fog: C('#ffe3bd'),
    hemiSky: C('#dcefff'), hemiGround: C('#ffd9a8'), hemi: 0.85, sun: C('#fff0d8'), sunI: 1.45, dir: V(0.55, 0.62, 0.56),
    cloud: C('#ffffff'), cloudEm: C('#aebbd0'), floor: C('#eef4fb'), water: C('#ffffff'), glow: 0, stars: 0, moon: 0, sunVis: 1,
  },
  dusk: {
    top: C('#2c3170'), mid: C('#d9683f'), horizon: C('#ffb347'), below: C('#e8a070'), fog: C('#f09a55'),
    hemiSky: C('#ffbb7a'), hemiGround: C('#5c3f6e'), hemi: 0.6, sun: C('#ff9440'), sunI: 1.3, dir: V(0.8, 0.2, -0.45),
    cloud: C('#ffe2b8'), cloudEm: C('#b8664a'), floor: C('#dd9a6c'), water: C('#ffd2a0'), glow: 0.8, stars: 0.15, moon: 0.2, sunVis: 1,
  },
  night: {
    top: C('#070d26'), mid: C('#17275a'), horizon: C('#34477d'), below: C('#1a2347'), fog: C('#243263'),
    hemiSky: C('#5068a8'), hemiGround: C('#1b2140'), hemi: 0.45, sun: C('#a9c1ff'), sunI: 0.55, dir: V(-0.45, 0.7, 0.4),
    cloud: C('#9fb0d6'), cloudEm: C('#25335c'), floor: C('#2a3766'), water: C('#8fa4d8'), glow: 1, stars: 1, moon: 1, sunVis: 0,
  },
};

function makeStars() {
  const r = rng(77);
  const pos = [];
  for (let i = 0; i < 700; i++) {
    const a = r() * Math.PI * 2;
    const y = 0.08 + r() * 0.92;
    const rr = Math.sqrt(1 - y * y);
    pos.push(Math.cos(a) * rr * 620, y * 620, Math.sin(a) * rr * 620);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.7)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * 時間與光線總控：天空、太陽、月亮、星星、霧、雲色，以及入夜後窗戶、月台燈與列車頭燈。
 * timeKey 改變時會慢慢過渡，不會突然跳色。
 */
export function TimeOfDay({ timeKey, reduced, shadows }) {
  const { scene, gl } = useThree();
  const hemi = useRef();
  const sunLight = useRef();
  const sunGroup = useRef();
  const moonGroup = useRef();
  const starMat = useMemo(() => new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }), []);
  const starGeo = useMemo(makeStars, []);
  const glowTex = useMemo(glowTexture, []);
  const sunGlowMat = useMemo(() => new THREE.SpriteMaterial({ map: glowTex, color: '#ffe9b0', transparent: true, depthWrite: false, fog: false, toneMapped: false }), [glowTex]);
  const moonGlowMat = useMemo(() => new THREE.SpriteMaterial({ map: glowTex, color: '#9fb6ff', transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }), [glowTex]);
  const discMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#fff7d6', fog: false, toneMapped: false, transparent: true }), []);
  const moonMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#f4f1de', fog: false, toneMapped: false, transparent: true, opacity: 0 }), []);

  // 目前的過渡狀態（第一次直接套用，之後慢慢靠近）
  const cur = useRef(null);
  const tmpDir = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    shared.uTime.value = clock.elapsedTime;
    const P = PRESETS[timeKey] || PRESETS.day;
    if (!cur.current) {
      cur.current = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v.clone ? v.clone() : v]));
    }
    const c = cur.current;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 1.4);
    for (const key of Object.keys(P)) {
      const v = P[key];
      if (v.isColor) c[key].lerp(v, k);
      else if (v.isVector3) c[key].lerp(v, k).normalize();
      else c[key] += (v - c[key]) * k;
    }

    skyMat.uniforms.top.value.copy(c.top);
    skyMat.uniforms.mid.value.copy(c.mid);
    skyMat.uniforms.horizon.value.copy(c.horizon);
    skyMat.uniforms.below.value.copy(c.below);
    if (scene.fog) scene.fog.color.copy(c.fog);
    gl.setClearColor(c.fog);
    cloudMat.color.copy(c.cloud);
    cloudMat.emissive.copy(c.cloudEm);
    puffMat.color.copy(c.cloud);
    puffMat.emissive.copy(c.cloudEm);
    seaFloorMat.color.copy(c.floor);
    waterMat.color.copy(c.water);
    riverMat.color.set('#69c8f2').multiply(c.water);

    if (hemi.current) {
      hemi.current.color.copy(c.hemiSky);
      hemi.current.groundColor.copy(c.hemiGround);
      hemi.current.intensity = c.hemi;
    }
    if (sunLight.current) {
      // 白天跟著太陽，夜晚改成月光方向
      tmpDir.copy(c.dir);
      sunLight.current.position.copy(tmpDir).multiplyScalar(120);
      sunLight.current.color.copy(c.sun);
      sunLight.current.intensity = c.sunI;
    }
    if (sunGroup.current) {
      sunGroup.current.position.copy(c.dir).multiplyScalar(520);
      discMat.opacity = c.sunVis;
      sunGlowMat.opacity = c.sunVis;
      sunGlowMat.color.copy(c.sun).lerp(new THREE.Color('#ffffff'), 0.3);
      sunGroup.current.visible = c.sunVis > 0.02;
    }
    if (moonGroup.current) {
      moonMat.opacity = c.moon;
      moonGlowMat.opacity = c.moon * 0.8;
      moonGroup.current.visible = c.moon > 0.02;
    }
    starMat.opacity = c.stars;
    shared.uGlow.value = c.glow;
    beamMat.opacity = c.glow * 0.55;
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={['#dcefff', '#ffd9a8', 0.85]} />
      <directionalLight
        ref={sunLight}
        position={[66, 74, 67]}
        color="#fff0d8"
        intensity={1.45}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-75}
        shadow-camera-right={75}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
        shadow-camera-near={10}
        shadow-camera-far={320}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
      />
      <group ref={sunGroup}>
        <sprite scale={[190, 190, 1]} material={sunGlowMat} />
        <mesh material={discMat}>
          <icosahedronGeometry args={[16, 1]} />
        </mesh>
      </group>
      <group ref={moonGroup} position={new THREE.Vector3(-0.5, 0.55, -0.67).normalize().multiplyScalar(520)}>
        <sprite scale={[120, 120, 1]} material={moonGlowMat} />
        <mesh material={moonMat}>
          <icosahedronGeometry args={[12, 1]} />
        </mesh>
      </group>
      <points geometry={starGeo} material={starMat} frustumCulled={false} />
    </>
  );
}
