import { useMemo, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { mat, glow } from './lowpoly.js';
import { G, Box, Sign } from './parts.jsx';
import { lines } from '../data/siteData.js';

const UP = new THREE.Vector3(0, 1, 0);
const RAIL_GAP = 0.36;

/** 沿著曲線做出一條平面帶狀的高架軌道橋面 */
function ribbon(curve, width, segs) {
  const pos = [];
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const side = curve.getTangentAt(t).cross(UP).normalize().multiplyScalar(width / 2);
    pos.push(p.x + side.x, p.y - 0.08, p.z + side.z, p.x - side.x, p.y - 0.08, p.z - side.z);
    if (i < segs) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function rail(curve, offset, segs) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const side = curve.getTangentAt(t).cross(UP).normalize().multiplyScalar(offset);
    pts.push(p.add(side).add(new THREE.Vector3(0, 0.05, 0)));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, 0.045, 5, false);
}

function Sleepers({ curves }) {
  const ref = useRef();
  const mats = useMemo(() => {
    const out = [];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3(0.12, 0.06, 1.0);
    for (const c of curves) {
      const n = Math.floor(c.getLength() / 0.55);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const p = c.getPointAt(t);
        const tan = c.getTangentAt(t);
        q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), tan);
        m.compose(p.clone().add(new THREE.Vector3(0, -0.02, 0)), q, s);
        out.push(m.clone());
      }
    }
    return out;
  }, [curves]);
  useLayoutEffect(() => {
    mats.forEach((m, i) => ref.current.setMatrixAt(i, m));
    ref.current.instanceMatrix.needsUpdate = true;
  }, [mats]);
  return <instancedMesh ref={ref} args={[G.box, mat('#7a5a44'), mats.length]} frustumCulled={false} />;
}

/** 月台：橋面、支柱、遮雨棚、無障礙電梯 */
function Platform({ station, point, axis, hub }) {
  const yaw = Math.atan2(-axis.z, axis.x);
  const ground = station.island.y;
  const h = point.y - ground;
  const lineColor = lines[station.line].color;
  const width = hub ? 4.2 : 3.4;
  const len = 6.6;
  return (
    <group position={point} rotation={[0, yaw, 0]}>
      <Box s={[len, 0.24, width]} color="#f4efe6" position={[0, -0.22, 0]} />
      <Box s={[len, 0.03, 0.16]} color="#ffd400" position={[0, -0.07, width / 2 - 0.25]} />
      <Box s={[len, 0.03, 0.16]} color="#ffd400" position={[0, -0.07, -width / 2 + 0.25]} />
      {[-2.6, 2.6].map((x) =>
        [-1, 1].map((z) => (
          <mesh key={`${x}${z}`} geometry={G.cyl6} material={mat('#e4ddd2')} scale={[0.18, h, 0.18]} position={[x, -h / 2 - 0.2, z * (width / 2 - 0.4)]} />
        )),
      )}
      {/* 遮雨棚 */}
      {[-2.4, 0, 2.4].map((x) =>
        [-1, 1].map((z) => (
          <mesh key={`p${x}${z}`} geometry={G.cyl6} material={mat('#ffffff')} scale={[0.05, 1.9, 0.05]} position={[x, 0.85, z * 1.0]} />
        )),
      )}
      <Box s={[len - 0.6, 0.12, 2.3]} color={lineColor} position={[0, 1.85, 0]} />
      <mesh geometry={G.box} material={glow('#fff8e6', '#fff1c4', 2)} scale={[len - 1.2, 0.04, 0.5]} position={[0, 1.77, 0]} />
      {hub && (
        <>
          <Box s={[len - 0.6, 0.06, 0.4]} color={lines.learn.color} position={[0, 1.94, -0.5]} />
          <Box s={[len - 0.6, 0.06, 0.4]} color={lines.safe.color} position={[0, 1.94, 0.5]} />
        </>
      )}
      <Sign text={`第 ${station.no} 站　${station.name}`} h={0.34} position={[0, 1.55, 0]} bg="#ffffff" fg="#1c2a4a" border={lineColor} />
      {/* 無障礙電梯 */}
      <group position={[-1.6, 0, -width / 2 - 0.75]}>
        <mesh geometry={G.box} material={glow('#bfe6ff', '#cfeaff', 0.9)} scale={[1, h + 1.9, 1]} position={[0, (h + 1.9) / 2 - h - 0.1, 0]} />
        <Box s={[1.1, 0.12, 1.1]} color="#2f7fe0" position={[0, 1.85, 0]} />
        <Box s={[0.5, 0.75, 0.04]} color="#8a96a8" position={[0, -h + 0.28, -0.52]} />
        <Box s={[1.2, 0.12, 0.6]} color="#e4ddd2" position={[0, -0.2, 0.55]} />
        <Sign text="電梯" h={0.3} position={[0, 1.2, -0.53]} bg="#2f7fe0" fg="#ffffff" />
      </group>
    </group>
  );
}

export function Track({ net, stations }) {
  const data = useMemo(() => {
    const segs = net.edgeList.map((e) => ({
      key: `${e.a}${e.b}`,
      color: lines[e.line].color,
      deck: ribbon(e.curve, 1.25, 90),
      railA: rail(e.curve, RAIL_GAP, 90),
      railB: rail(e.curve, -RAIL_GAP, 90),
    }));
    const stubs = net.stubs.map((s) => {
      const c = new THREE.LineCurve3(s.from.clone(), s.from.clone().add(s.dir.clone().multiplyScalar(3.4)));
      return {
        key: s.id,
        curve: c,
        color: lines[net.byId[s.id].line].color,
        deck: ribbon(c, 1.25, 2),
        railA: rail(c, RAIL_GAP, 2),
        railB: rail(c, -RAIL_GAP, 2),
        end: s.from.clone().add(s.dir.clone().multiplyScalar(3.4)),
        yaw: Math.atan2(-s.dir.z, s.dir.x),
      };
    });
    return { segs, stubs, curves: [...net.edgeList.map((e) => e.curve), ...stubs.map((s) => s.curve)] };
  }, [net]);

  const railMat = mat('#9aa3b5');
  return (
    <group>
      {[...data.segs, ...data.stubs].map((s) => (
        <group key={s.key}>
          <mesh geometry={s.deck} material={mat(s.color, { side: THREE.DoubleSide })} />
          <mesh geometry={s.railA} material={railMat} />
          <mesh geometry={s.railB} material={railMat} />
        </group>
      ))}
      {data.stubs.map((s) => (
        <group key={`b${s.key}`} position={s.end} rotation={[0, s.yaw, 0]}>
          <Box s={[0.3, 0.5, 1.1]} color="#e8392f" position={[0, 0.2, 0]} />
          <Box s={[0.32, 0.12, 1.12]} color="#ffffff" position={[0, 0.3, 0]} />
        </group>
      ))}
      <Sleepers curves={data.curves} />
      {stations.map((s) => (
        <Platform key={s.id} station={s} point={net.point[s.id]} axis={net.axis[s.id]} hub={!!s.hub} />
      ))}
    </group>
  );
}
