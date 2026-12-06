import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const UP = new THREE.Vector3(0, 1, 0);
export const INTRO_PATH = [
  [-128, 78, 128],
  [-92, 50, 90],
  [-70, 30, 62],
  [-56, 17, 38],
];
const INTRO_SECONDS = 6.5;

/**
 * 鏡頭導演：歡迎畫面環繞 → 穿雲俯衝進站 → 追著列車飛行 → 到站後可自由拖曳觀看。
 */
export function CameraRig({ phase, current, stations, trainCtrl, reduced, skipSignal, onIntroDone, isMobile, overlay = {} }) {
  const { camera, gl, size } = useThree();
  const [controls, setControls] = useState(null);
  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement);
    c.enabled = false;
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.enablePan = false;
    c.minDistance = 7;
    c.maxDistance = 46;
    c.maxPolarAngle = Math.PI * 0.46;
    c.rotateSpeed = 0.6;
    setControls(c);
    return () => c.dispose();
  }, [camera, gl]);

  const st = useRef({ look: new THREE.Vector3(0, 0, 0), settled: false, introT: 0, orbit: 0, snap: true, prevPhase: null });
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), tgt: new THREE.Vector3(), side: new THREE.Vector3() }), []);
  const doneRef = useRef(onIntroDone);
  doneRef.current = onIntroDone;

  const station = stations.find((s) => s.id === current);
  const viewFor = (s) => {
    const zoom = isMobile ? 1.22 : 1;
    const c = new THREE.Vector3(s.island.x, s.island.y, s.island.z);
    return {
      pos: c.clone().add(new THREE.Vector3(...s.camera).multiplyScalar(zoom)),
      tgt: c.clone().add(new THREE.Vector3(0, 2, 0)),
    };
  };

  const introCurve = useMemo(() => {
    const end = viewFor(station || stations[0]).pos;
    return new THREE.CatmullRomCurve3([...INTRO_PATH.map((p) => new THREE.Vector3(...p)), end], false, 'centripetal');
  }, [stations, isMobile, station]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!controls) return;
    const s = st.current;
    if (phase === 'intro') s.introT = 0;
    if (phase === 'arrived') s.settled = false;
    if (phase === 'traveling') {
      controls.enabled = false;
      s.look.copy(controls.target);
    }
    s.prevPhase = phase;
  }, [phase, current, controls]);

  useEffect(() => {
    st.current.snap = true;
    if (phase === 'intro') st.current.introT = 1;
  }, [skipSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  // 介面卡片蓋住畫面的一部分時，把 3D 畫面的中心移到空出來的地方
  const shift = useRef({ x: 0, y: 0 });
  const applyShift = (dt) => {
    const W = size.width;
    const H = size.height;
    const narrow = W <= 760;
    let tx = 0;
    let ty = 0;
    if (phase === 'welcome') {
      if (narrow) ty = H * 0.22;
      else tx = -Math.min(560 + 2 * Math.max(16, W * 0.05), W * 0.6) / 2;
    } else if (overlay.panel) {
      if (narrow) ty = overlay.sheetOpen ? Math.max(0, H * 0.26 - 75) : 0;
      else {
        tx = (Math.min(410, W * 0.38) + 16) / 2;
        ty = 46;
      }
    }
    const k = reduced ? 1 : 1 - Math.exp(-dt * 3);
    shift.current.x += (tx - shift.current.x) * k;
    shift.current.y += (ty - shift.current.y) * k;
    const { x, y } = shift.current;
    if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) {
      if (camera.view?.enabled) camera.clearViewOffset();
    } else camera.setViewOffset(W, H, x, y, W, H);
  };

  useFrame((_, rawDt) => {
    if (!controls) return;
    const dt = Math.min(rawDt, 0.1);
    const s = st.current;
    applyShift(dt);
    let k = 1 - Math.exp(-dt * 2.4);
    if (reduced || s.snap) k = 1;

    if (phase === 'welcome') {
      s.orbit += dt * (reduced ? 0 : 0.035);
      const r = isMobile ? 112 : 92;
      tmp.pos.set(-4 + Math.cos(s.orbit + 1.9) * r, 40, 4 + Math.sin(s.orbit + 1.9) * r);
      tmp.tgt.set(-4, -2, 2);
    } else if (phase === 'intro') {
      s.introT = Math.min(1, s.introT + dt / INTRO_SECONDS);
      const e = s.introT < 0.5 ? 2 * s.introT * s.introT : 1 - (-2 * s.introT + 2) ** 2 / 2;
      introCurve.getPointAt(e, tmp.pos);
      const v = viewFor(station || stations[0]);
      tmp.tgt.set(-10, -4, 0).lerp(v.tgt, Math.min(1, e * 1.4));
      camera.position.copy(tmp.pos);
      s.look.lerp(tmp.tgt, 1 - Math.exp(-dt * 4));
      camera.lookAt(s.look);
      if (s.introT >= 1) doneRef.current();
      s.snap = false;
      return;
    } else if (phase === 'traveling') {
      const d = trainCtrl.dir;
      tmp.side.copy(d).cross(UP).normalize();
      const back = isMobile ? 13 : 10.5;
      tmp.pos.copy(trainCtrl.pos).addScaledVector(d, -back).addScaledVector(tmp.side, 3.2).add(new THREE.Vector3(0, 4.8, 0));
      tmp.tgt.copy(trainCtrl.pos).addScaledVector(d, 3.5);
      k = reduced || s.snap ? 1 : 1 - Math.exp(-dt * 3);
    } else if (phase === 'arrived' && station) {
      if (s.settled) {
        controls.update();
        return;
      }
      const v = viewFor(station);
      tmp.pos.copy(v.pos);
      tmp.tgt.copy(v.tgt);
      if (camera.position.distanceTo(tmp.pos) < 0.25 || k === 1) {
        camera.position.copy(tmp.pos);
        s.look.copy(tmp.tgt);
        camera.lookAt(s.look);
        controls.target.copy(tmp.tgt);
        controls.enabled = true;
        controls.update();
        s.settled = true;
        s.snap = false;
        return;
      }
    }
    camera.position.lerp(tmp.pos, k);
    s.look.lerp(tmp.tgt, k);
    camera.lookAt(s.look);
    s.snap = false;
  });
  return null;
}
