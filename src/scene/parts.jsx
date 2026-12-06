import { useMemo } from 'react';
import * as THREE from 'three';
import { mat, basic, glow, labelTexture } from './lowpoly.js';

/** 共用幾何體：所有方塊、圓柱都從這裡縮放取用，減少記憶體 */
export const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl6: new THREE.CylinderGeometry(1, 1, 1, 6),
  cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
  cone4: new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4),
  cone6: new THREE.ConeGeometry(1, 1, 6),
  cone7: new THREE.ConeGeometry(1, 1, 7),
  ico: new THREE.IcosahedronGeometry(1, 0),
  ico1: new THREE.IcosahedronGeometry(1, 1),
  plane: new THREE.PlaneGeometry(1, 1),
  body: new THREE.CylinderGeometry(0.17, 0.22, 0.52, 6),
};

export function Box({ s = [1, 1, 1], color, lit, ...rest }) {
  return <mesh geometry={G.box} material={lit ? glow(color) : mat(color)} scale={s} {...rest} />;
}

/** 雙面招牌：正反兩面都看得到正確方向的文字 */
export function Sign({ text, h = 0.45, bg, fg, border, dot, post = 0, postColor = '#8a6a4f', ...rest }) {
  const { tex, aspect } = useMemo(() => labelTexture(text, { bg, fg, border, dot }), [text, bg, fg, border, dot]);
  const m = useMemo(() => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), [tex]);
  const w = h * aspect;
  return (
    <group {...rest}>
      <group position={[0, post, 0]}>
        <mesh geometry={G.plane} material={m} scale={[w, h, 1]} position={[0, 0, 0.012]} />
        <mesh geometry={G.plane} material={m} scale={[w, h, 1]} position={[0, 0, -0.012]} rotation={[0, Math.PI, 0]} />
        <Box s={[w + 0.06, h + 0.06, 0.02]} color="#ffffff" />
      </group>
      {post > 0 && (
        <>
          <mesh geometry={G.cyl6} material={mat(postColor)} scale={[0.04, post, 0.04]} position={[-w * 0.38, post / 2 - h / 2, 0]} />
          <mesh geometry={G.cyl6} material={mat(postColor)} scale={[0.04, post, 0.04]} position={[w * 0.38, post / 2 - h / 2, 0]} />
        </>
      )}
    </group>
  );
}

export function Tree({ kind = 'pine', s = 1, color = '#3fae5a', ...rest }) {
  return (
    <group scale={s} {...rest}>
      <mesh geometry={G.cyl6} material={mat('#8b5e3c')} scale={[0.12, 0.6, 0.12]} position={[0, 0.3, 0]} />
      {kind === 'pine' ? (
        <>
          <mesh geometry={G.cone7} material={mat(color)} scale={[0.75, 1.0, 0.75]} position={[0, 1.0, 0]} />
          <mesh geometry={G.cone7} material={mat(color)} scale={[0.55, 0.85, 0.55]} position={[0, 1.55, 0]} />
        </>
      ) : (
        <mesh geometry={G.ico} material={mat(color)} scale={[0.7, 0.75, 0.7]} position={[0, 1.15, 0]} />
      )}
    </group>
  );
}

/** 小人偶：大人或小朋友 */
export function Person({ shirt = '#4a90e2', skin = '#f6d2b0', hair = '#3b2a20', kid = false, vest, ...rest }) {
  const k = kid ? 0.75 : 1;
  return (
    <group scale={k} {...rest}>
      <mesh geometry={G.box} material={mat('#3d4a6b')} scale={[0.26, 0.3, 0.16]} position={[0, 0.15, 0]} />
      <mesh geometry={G.body} material={mat(vest || shirt)} position={[0, 0.55, 0]} />
      <mesh geometry={G.ico} material={mat(skin)} scale={0.18} position={[0, 0.98, 0]} />
      <mesh geometry={G.ico} material={mat(hair)} scale={[0.19, 0.1, 0.19]} position={[0, 1.08, -0.02]} />
      {kid && <mesh geometry={G.box} material={mat('#ffcf3f')} scale={[0.3, 0.32, 0.12]} position={[0, 0.58, -0.17]} />}
    </group>
  );
}

/** 房子：方塊主體 + 金字塔屋頂 + 門窗 */
export function Building({ w = 2, d = 1.6, h = 1.4, color = '#fff4e0', roof = '#e9604f', roofH = 0.8, door = '#7a4b2a', windows = 2, children, ...rest }) {
  const wins = [];
  for (let i = 0; i < windows; i++) {
    const x = windows === 1 ? 0 : -w * 0.32 + (i * w * 0.64) / (windows - 1);
    if (Math.abs(x) < 0.3) continue;
    wins.push(x);
  }
  return (
    <group {...rest}>
      <Box s={[w, h, d]} color={color} position={[0, h / 2, 0]} />
      <mesh geometry={G.cone4} material={mat(roof)} scale={[w + 0.25, roofH, d + 0.25]} position={[0, h + roofH / 2, 0]} />
      <Box s={[0.42, 0.72, 0.05]} color={door} position={[0, 0.36, d / 2 + 0.02]} />
      {wins.map((x) => (
        <Box key={x} s={[0.36, 0.36, 0.05]} color="#5fb6e8" lit position={[x, h * 0.6, d / 2 + 0.02]} />
      ))}
      {children}
    </group>
  );
}

export function Flag({ color = '#ff6f61', h = 1.6, ...rest }) {
  return (
    <group {...rest}>
      <mesh geometry={G.cyl6} material={mat('#e8e8e8')} scale={[0.035, h, 0.035]} position={[0, h / 2, 0]} />
      <mesh geometry={G.box} material={mat(color)} scale={[0.5, 0.32, 0.02]} position={[0.26, h - 0.2, 0]} />
    </group>
  );
}

export function Bench(props) {
  return (
    <group {...props}>
      <Box s={[1, 0.08, 0.34]} color="#c98a4b" position={[0, 0.34, 0]} />
      <Box s={[1, 0.3, 0.06]} color="#c98a4b" position={[0, 0.55, -0.15]} />
      <Box s={[0.08, 0.34, 0.3]} color="#6b6f7a" position={[-0.42, 0.17, 0]} />
      <Box s={[0.08, 0.34, 0.3]} color="#6b6f7a" position={[0.42, 0.17, 0]} />
    </group>
  );
}

export function Car({ color = '#4fa3e3', ...rest }) {
  return (
    <group {...rest}>
      <Box s={[0.8, 0.32, 1.5]} color={color} position={[0, 0.3, 0]} />
      <Box s={[0.7, 0.3, 0.8]} color="#dff3ff" position={[0, 0.6, -0.1]} />
      {[-0.5, 0.5].map((z) =>
        [-0.42, 0.42].map((x) => (
          <mesh key={`${x}${z}`} geometry={G.cyl8} material={mat('#2b2f3a')} scale={[0.15, 0.1, 0.15]} rotation={[0, 0, Math.PI / 2]} position={[x, 0.15, z]} />
        )),
      )}
    </group>
  );
}

export function Lamp(props) {
  return (
    <group {...props}>
      <mesh geometry={G.cyl6} material={mat('#56607a')} scale={[0.04, 1.5, 0.04]} position={[0, 0.75, 0]} />
      <mesh geometry={G.ico} material={glow('#fff3b0', '#ffe9a0', 2.4)} scale={0.13} position={[0, 1.55, 0]} />
    </group>
  );
}

/** 花圃 */
export function Flowers({ colors = ['#ff7aa8', '#ffd447', '#ffffff'], ...rest }) {
  return (
    <group {...rest}>
      <Box s={[1.1, 0.16, 0.5]} color="#9a6b45" position={[0, 0.08, 0]} />
      {[-0.38, -0.12, 0.14, 0.38].map((x, i) => (
        <mesh key={x} geometry={G.ico} material={mat(colors[i % colors.length])} scale={0.11} position={[x, 0.24, (i % 2) * 0.12 - 0.06]} />
      ))}
    </group>
  );
}
