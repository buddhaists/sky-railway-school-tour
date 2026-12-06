import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { stations, edges, lines } from '../data/siteData.js';
import { buildNetwork } from './network.js';
import { Island, StationLabel, WaterTicker } from './Island.jsx';
import { PROPS } from './Props.jsx';
import { Track } from './Track.jsx';
import { Train } from './Train.jsx';
import { Sky, CloudSea, PassClouds, Airships, HORIZON } from './Atmosphere.jsx';
import { TimeOfDay } from './TimeOfDay.jsx';
import { PostFX } from './PostFX.jsx';
import { CameraRig, INTRO_PATH } from './CameraRig.jsx';
import { Tree, Building } from './parts.jsx';

/** 點綴用的小浮島 */
const ISLETS = [
  { p: [-58, 9, -26], r: 2.6, kind: 'house', roof: '#ff8a7a' },
  { p: [-22, -4, 24], r: 2.2, kind: 'trees' },
  { p: [-4, 11, -30], r: 2.8, kind: 'house', roof: '#5a7be0' },
  { p: [46, 9, 2], r: 2.4, kind: 'trees' },
  { p: [-64, -3, 30], r: 3, kind: 'trees' },
  { p: [8, -7, 32], r: 2.4, kind: 'house', roof: '#ffa41b' },
  { p: [48, 14, -32], r: 2.2, kind: 'trees' },
  { p: [-40, 15, -48], r: 2, kind: 'trees' },
];

function Islet({ p, r, kind, roof, i, reduced }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (ref.current && !reduced) ref.current.position.y = p[1] + Math.sin(clock.elapsedTime * 0.5 + i) * 0.5;
  });
  return (
    <group ref={ref} position={p}>
      <Island position={[0, 0, 0]} r={r} seed={100 + i * 7} grass="#8fd65c" waterfall={i % 3 === 0 ? 90 + i * 20 : undefined} fall={p[1] + 16}>
        {kind === 'house' ? (
          <>
            <Building w={1.4} d={1.2} h={0.9} roof={roof} roofH={0.6} windows={1} rotation={[0, i, 0]} />
            <Tree position={[r * 0.6, 0, -r * 0.3]} s={0.7} />
          </>
        ) : (
          <>
            <Tree position={[-r * 0.3, 0, 0]} s={0.9} />
            <Tree position={[r * 0.35, 0, r * 0.2]} kind="round" s={0.75} color="#5cc25a" />
            <Tree position={[0, 0, -r * 0.45]} s={0.6} />
          </>
        )}
      </Island>
    </group>
  );
}

/** 島上的模型載入後，統一打開投影（雲、水、天空除外） */
function ShadowSetup({ enabled }) {
  const { scene } = useThree();
  useEffect(() => {
    if (!enabled) return;
    const id = setTimeout(() => {
      scene.traverse((o) => {
        if (!o.isMesh || o.userData.noShadow) return;
        const m = o.material;
        if (m.transparent || m.side === THREE.BackSide || m.isShaderMaterial) return;
        o.castShadow = true;
        o.receiveShadow = true;
      });
    }, 150);
    return () => clearTimeout(id);
  }, [enabled, scene]);
  return null;
}

function Scene({ phase, current, travel, doorsOpen, reduced, skipSignal, onIntroDone, onArrive, onSelect, isMobile, overlay, timeKey }) {
  const net = useMemo(() => buildNetwork(stations, edges), []);
  const trainCtrl = useMemo(() => ({ pos: new THREE.Vector3(), dir: new THREE.Vector3(1, 0, 0), moving: false }), []);
  const cloudCenters = useMemo(
    () => [
      ...net.edgeList.map((e) => {
        const p = e.curve.getPointAt(0.5);
        return [p.x, p.y + 0.4, p.z, 2.6];
      }),
      [...INTRO_PATH[1], 7],
      [...INTRO_PATH[2], 5],
      [-30, 24, -42, 5],
      [30, 27, -34, 6],
      [52, 19, 34, 5],
      [-66, 21, -6, 5],
      [12, 31, 50, 6],
      [-8, 26, 18, 4],
    ],
    [net],
  );
  const select = (id) => {
    if (phase === 'arrived') onSelect(id);
  };

  return (
    <>
      <fog attach="fog" args={[HORIZON, 80, 340]} />
      <TimeOfDay timeKey={timeKey} reduced={reduced} shadows={!isMobile} />
      <Sky />
      <CloudSea count={isMobile ? 170 : 300} reduced={reduced} />
      <PassClouds centers={cloudCenters} />
      <WaterTicker reduced={reduced} />

      {stations.map((s, i) => {
        const Props = PROPS[s.id];
        const { x, y, z, r, grass, waterfall } = s.island;
        return (
          <group key={s.id}>
            <group
              onClick={(e) => {
                e.stopPropagation();
                if (e.delta < 8) select(s.id);
              }}
            >
              <Island position={[x, y, z]} r={r} grass={grass} seed={11 + i * 13} waterfall={waterfall} fall={y + 16}>
                {Props && <Props />}
              </Island>
            </group>
            {!(phase === 'arrived' && s.id === current) && (
              <StationLabel station={s} line={lines[s.line]} active={s.id === current} onSelect={select} position={[x, y + 7.6, z]} />
            )}
          </group>
        );
      })}
      {ISLETS.map((it, i) => (
        <Islet key={i} {...it} i={i} reduced={reduced} />
      ))}

      <Track net={net} stations={stations} />
      <Train
        net={net}
        current={current}
        travel={travel}
        doorsOpen={doorsOpen}
        reduced={reduced}
        skipSignal={skipSignal}
        onArrive={onArrive}
        ctrl={trainCtrl}
      />
      <Airships reduced={reduced} />
      <CameraRig
        phase={phase}
        current={current}
        stations={stations}
        trainCtrl={trainCtrl}
        reduced={reduced}
        skipSignal={skipSignal}
        onIntroDone={onIntroDone}
        isMobile={isMobile}
        overlay={overlay}
      />
      <ShadowSetup enabled={!isMobile} />
      {!isMobile && <PostFX />}
    </>
  );
}

export default function World(props) {
  return (
    <Canvas
      className="world"
      flat
      shadows={!props.isMobile}
      dpr={[1, props.isMobile ? 1.6 : 2]}
      camera={{ fov: props.isMobile ? 58 : 48, near: 0.3, far: 1500, position: [-80, 40, 60] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => gl.setClearColor(HORIZON)}
      aria-hidden="true"
    >
      <Scene {...props} />
    </Canvas>
  );
}
