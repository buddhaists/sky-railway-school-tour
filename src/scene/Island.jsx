import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mat, rough, rng, waterTexture, labelTexture } from './lowpoly.js';
import { G } from './parts.jsx';

export const waterMat = new THREE.MeshBasicMaterial({
  map: waterTexture(),
  transparent: true,
  opacity: 0.88,
  side: THREE.DoubleSide,
  depthWrite: false,
  toneMapped: false,
});
export const riverMat = new THREE.MeshBasicMaterial({ color: '#69c8f2', toneMapped: false });
const mistMat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true, transparent: true, opacity: 0.85 });

/** 所有瀑布共用同一張貼圖，只要捲動一次 */
export function WaterTicker({ reduced }) {
  useFrame((_, dt) => {
    if (!reduced) waterMat.map.offset.y += dt * 0.9;
  });
  return null;
}

/** 漂浮島嶼：草地頂面 + 泥土層 + 倒錐形岩石，邊緣有瀑布流向雲海 */
export function Island({ position, r = 6, grass = '#86d35f', seed = 1, waterfall, fall = 16, children, ...rest }) {
  const geo = useMemo(() => {
    const top = rough(new THREE.CylinderGeometry(r, r * 0.97, 0.7, 11, 1), 0.28, seed, 0.3);
    const dirt = rough(new THREE.CylinderGeometry(r * 0.97, r * 0.82, 1.3, 11, 1), 0.4, seed + 1);
    const rockH = r * 1.6;
    const rock = rough(new THREE.ConeGeometry(r * 0.84, rockH, 10, 4).rotateX(Math.PI), r * 0.13, seed + 2);
    const rnd = rng(seed + 3);
    const bits = [0, 1, 2].map((i) => {
      const a = rnd() * Math.PI * 2;
      const rr = r * (0.5 + rnd() * 0.25);
      return { pos: [Math.cos(a) * rr, -2.6 - rnd() * 2, Math.sin(a) * rr], s: 0.5 + rnd() * 0.6, key: i };
    });
    return { top, dirt, rock, rockH, bits };
  }, [r, seed]);

  const fallH = fall;
  const wa = waterfall === undefined ? null : (waterfall * Math.PI) / 180;
  const mist = useRef();
  useFrame(({ clock }) => {
    if (mist.current) {
      const k = 1 + Math.sin(clock.elapsedTime * 1.6 + seed) * 0.08;
      mist.current.scale.setScalar(k);
    }
  });

  return (
    <group position={position} {...rest}>
      <mesh geometry={geo.top} material={mat(grass)} position={[0, -0.35, 0]} />
      <mesh geometry={geo.dirt} material={mat('#c08a58')} position={[0, -1.35, 0]} />
      <mesh geometry={geo.rock} material={mat('#a48d7a')} position={[0, -2 - geo.rockH / 2, 0]} />
      {geo.bits.map((b) => (
        <mesh key={b.key} geometry={G.ico} material={mat('#9a8270')} scale={[b.s, b.s * 1.6, b.s]} position={b.pos} />
      ))}
      {wa !== null && (
        <group rotation={[0, -wa, 0]}>
          {/* 小溪：從島中央流到邊緣 */}
          <mesh geometry={G.box} material={riverMat} scale={[r * 0.55, 0.06, 0.75]} position={[r * 0.72, 0.03, 0]} />
          <mesh geometry={G.box} material={mat('#ffffff')} scale={[0.25, 0.1, 0.9]} position={[r - 0.05, 0.04, 0]} />
          {/* 瀑布：從島緣垂直落下 */}
          <mesh geometry={G.plane} material={waterMat} scale={[0.85, fallH, 1]} position={[r + 0.12, -fallH / 2, 0]} rotation={[0, Math.PI / 2, 0]} />
          <mesh geometry={G.plane} material={waterMat} scale={[0.5, fallH * 0.92, 1]} position={[r + 0.3, -fallH * 0.46 - 0.3, 0]} rotation={[0, Math.PI / 2, 0]} />
          <group ref={mist} position={[r + 0.3, -fallH + 0.4, 0]}>
            <mesh geometry={G.ico} material={mistMat} scale={[1.3, 0.8, 1.3]} />
            <mesh geometry={G.ico} material={mistMat} scale={[0.9, 0.6, 0.9]} position={[0.8, 0.3, 0.6]} />
            <mesh geometry={G.ico} material={mistMat} scale={[0.8, 0.5, 0.8]} position={[-0.3, 0.4, -0.8]} />
          </group>
        </group>
      )}
      {children}
    </group>
  );
}

/** 站名看板：浮在島嶼上方，點一下就能搭車前往 */
export function StationLabel({ station, line, active, onSelect, position }) {
  const { tex, aspect } = useMemo(
    () =>
      labelTexture(station.name, {
        bg: active ? '#1c2a4a' : '#ffffff',
        fg: active ? '#ffffff' : '#1c2a4a',
        size: 64,
        border: line.color,
        dot: { color: line.color, fg: line.text, text: String(station.no) },
      }),
    [station, line, active],
  );
  const h = active ? 1.35 : 1.1;
  return (
    <sprite
      position={position}
      scale={[h * aspect, h, 1]}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta < 8) onSelect(station.id);
      }}
      onPointerOver={() => (document.body.style.cursor = 'pointer')}
      onPointerOut={() => (document.body.style.cursor = '')}
    >
      <spriteMaterial map={tex} toneMapped={false} depthWrite={false} />
    </sprite>
  );
}
