import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mat, basic, glow, beamMat } from './lowpoly.js';
import { G, Box } from './parts.jsx';

const SPACING = 1.9; // 車廂間距
const BEAM = new THREE.ConeGeometry(1.1, 5.2, 10, 1, true); // 夜間頭燈光束
const OFFSETS = [SPACING, 0, -SPACING];
const BODY = '#f45b4f';
const ROOF = '#ffd166';
const DOOR = '#fff1c9';
const WINDOW = '#2c3e63';

/** 一節車廂；cab = 'front' 或 'back' 表示車頭方向 */
function Car({ cab, carRef, doorRefs }) {
  const len = cab ? 1.45 : 1.7;
  const zc = cab ? -0.12 : 0;
  const doorZ = cab ? -0.25 : 0;
  return (
    <group ref={carRef}>
      <group rotation={[0, cab === 'back' ? Math.PI : 0, 0]}>
        <Box s={[1, 0.82, len]} color={BODY} position={[0, 0.6, zc]} />
        <Box s={[1.04, 0.1, len + 0.04]} color={ROOF} position={[0, 1.06, zc]} />
        <Box s={[1.03, 0.08, len + 0.02]} color="#ffffff" position={[0, 0.33, zc]} />
        <mesh geometry={G.box} material={glow(WINDOW, '#ffd98a', 1.4)} scale={[1.04, 0.24, len - 0.3]} position={[0, 0.8, zc]} />
        {cab && (
          <>
            <Box s={[0.96, 0.5, 0.42]} color={BODY} position={[0, 0.45, 0.78]} />
            <Box s={[0.9, 0.42, 0.06]} color="#9fdcff" position={[0, 0.82, 0.66]} rotation={[-0.55, 0, 0]} />
            <mesh geometry={G.ico} material={basic('#fff6b0')} scale={0.08} position={[-0.3, 0.5, 1.0]} />
            <mesh geometry={G.ico} material={basic('#fff6b0')} scale={0.08} position={[0.3, 0.5, 1.0]} />
            <Box s={[0.97, 0.06, 0.44]} color="#ffffff" position={[0, 0.33, 0.78]} />
            {cab === 'front' && <mesh geometry={BEAM} material={beamMat} position={[0, 0.5, 3.6]} rotation={[-Math.PI / 2 + 0.07, 0, 0]} />}
          </>
        )}
        {[-0.5, 0.5].map((z) => (
          <Box key={z} s={[0.8, 0.14, 0.4]} color="#3a3f4b" position={[0, 0.12, z * (len - 0.4) + zc]} />
        ))}
        {[-1, 1].map((side) =>
          [-1, 1].map((half) => (
            <mesh
              key={`${side}${half}`}
              ref={(m) => m && doorRefs.set(m, { base: doorZ, half })}
              geometry={G.box}
              material={mat(DOOR)}
              scale={[0.04, 0.6, 0.3]}
              position={[side * 0.53, 0.62, doorZ + half * 0.15]}
            />
          )),
        )}
      </group>
    </group>
  );
}

const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);

/**
 * 天空小火車：三節對稱車廂（兩端都有車頭），沿著軌道曲線行駛。
 * ctrl 會回報列車位置與方向，給鏡頭追蹤使用。
 */
export function Train({ net, current, travel, doorsOpen, reduced, skipSignal, onArrive, ctrl }) {
  const cars = [useRef(), useRef(), useRef()];
  const doorRefs = useRef(new Map()).current;
  const st = useRef({ path: null, len: 1, t: 1, dur: 1, moving: false, target: null, open: 0 });
  const arriveRef = useRef(onArrive);
  arriveRef.current = onArrive;
  const tmp = useRef({ p: new THREE.Vector3(), t: new THREE.Vector3(), look: new THREE.Vector3() }).current;

  const makePath = (route) => {
    const path = new THREE.CurvePath();
    for (let i = 0; i < route.length - 1; i++) path.add(net.curve(route[i], route[i + 1]));
    return path;
  };

  // 一開始停在目前所在的車站
  if (!st.current.path) {
    const nb = net.neighbors[current][0];
    st.current.path = makePath([nb, current]);
    st.current.len = st.current.path.getLength();
    st.current.t = st.current.dur = 1;
  }

  useEffect(() => {
    if (!travel || travel.route.length < 2) return;
    const s = st.current;
    s.path = makePath(travel.route);
    s.len = s.path.getLength();
    s.t = 0;
    s.dur = reduced ? 0.05 : THREE.MathUtils.clamp(s.len / 6.5, 3.5, 11);
    s.moving = true;
    s.target = travel.route[travel.route.length - 1];
  }, [travel?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (st.current.moving) st.current.t = st.current.dur;
  }, [skipSignal]);

  const sample = (s, outP, outT) => {
    const { path, len } = st.current;
    if (s <= 0) {
      path.getPoint(0, outP);
      path.getTangent(0, outT);
      outP.addScaledVector(outT, s);
    } else if (s >= len) {
      path.getPoint(1, outP);
      path.getTangent(1, outT);
      outP.addScaledVector(outT, s - len);
    } else {
      path.getPoint(s / len, outP);
      path.getTangent(s / len, outT);
    }
  };

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const s = st.current;
    let arrived = false;
    if (s.moving) {
      s.t += dt;
      if (s.t >= s.dur) {
        s.t = s.dur;
        s.moving = false;
        arrived = true;
      }
    }
    const dist = ease(s.t / s.dur) * s.len;
    OFFSETS.forEach((o, i) => {
      const car = cars[i].current;
      if (!car) return;
      sample(dist + o, tmp.p, tmp.t);
      car.position.copy(tmp.p);
      car.lookAt(tmp.look.copy(tmp.p).add(tmp.t));
      if (i === 1) {
        ctrl.pos.copy(tmp.p);
        ctrl.dir.copy(tmp.t);
      }
    });
    ctrl.moving = s.moving;

    const target = doorsOpen && !s.moving ? 1 : 0;
    s.open += (target - s.open) * Math.min(1, dt * (reduced ? 30 : 5));
    for (const [m, d] of doorRefs) m.position.z = d.base + d.half * (0.15 + s.open * 0.3);

    if (arrived) arriveRef.current(s.target);
  });

  return (
    <group>
      <Car cab="front" carRef={cars[0]} doorRefs={doorRefs} />
      <Car carRef={cars[1]} doorRefs={doorRefs} />
      <Car cab="back" carRef={cars[2]} doorRefs={doorRefs} />
    </group>
  );
}
