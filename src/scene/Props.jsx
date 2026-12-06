import * as THREE from 'three';
import { mat, polar, faceOut } from './lowpoly.js';
import { G, Box, Sign, Tree, Person, Building, Flag, Bench, Car, Lamp, Flowers } from './parts.jsx';
import { lines } from '../data/siteData.js';

const RAINBOW = ['#ff5a5a', '#ff9f3f', '#ffd93f', '#5fd068', '#4aa8ff', '#8a6cff'];
const arcGeos = RAINBOW.map((_, i) => new THREE.TorusGeometry(1.95 - i * 0.16, 0.085, 4, 14, Math.PI));
const at = (deg, r, y = 0) => polar(deg, r, y);

/* ---------- 第 1 站：彩虹迎新報到島 ---------- */
function Welcome() {
  return (
    <group>
      {/* 彩虹迎新大門 */}
      <group position={at(78, 4.5)} rotation={[0, faceOut(78), 0]}>
        {arcGeos.map((g, i) => (
          <mesh key={i} geometry={g} material={mat(RAINBOW[i])} position={[0, 0.05, 0]} />
        ))}
        <mesh geometry={G.ico} material={mat('#ffffff')} scale={[0.75, 0.5, 0.6]} position={[-1.55, 0.2, 0]} />
        <mesh geometry={G.ico} material={mat('#ffffff')} scale={[0.75, 0.5, 0.6]} position={[1.55, 0.2, 0]} />
        <Sign text="歡迎新同學" h={0.42} position={[0, 2.35, 0]} bg="#ffffff" fg="#e2493b" />
        {[-0.5, 0, 0.5, 1.0].map((z) => (
          <Box key={z} s={[0.9, 0.04, 0.38]} color="#f3e2c3" position={[0, 0.02, -z - 0.6]} />
        ))}
      </group>
      {/* 報到服務台 */}
      <group position={at(18, 4)} rotation={[0, faceOut(100), 0]}>
        <Box s={[1.8, 0.62, 0.6]} color="#ffffff" position={[0, 0.31, 0]} />
        <Box s={[1.82, 0.12, 0.62]} color="#ff6f61" position={[0, 0.5, 0]} />
        {[[-1, -0.55], [1, -0.55], [-1, 0.55], [1, 0.55]].map(([x, z]) => (
          <mesh key={`${x}${z}`} geometry={G.cyl6} material={mat('#dddddd')} scale={[0.04, 1.6, 0.04]} position={[x, 0.8, z]} />
        ))}
        <mesh geometry={G.cone4} material={mat('#ffd447')} scale={[2.5, 0.6, 1.6]} position={[0, 1.9, 0]} />
        <Sign text="新生報到" h={0.36} position={[0, 1.35, 0.56]} bg="#ff6f61" fg="#ffffff" />
        <Person position={[0.3, 0, -0.55]} shirt="#5aa0e8" />
        <Person position={[-0.2, 0, 0.75]} shirt="#ff8fb1" kid rotation={[0, Math.PI, 0]} />
        <Person position={[-0.75, 0, 0.9]} shirt="#7c6cf0" rotation={[0, Math.PI, 0]} />
      </group>
      {/* 家長接送區 */}
      <group position={at(232, 4)} rotation={[0, faceOut(52), 0]}>
        <Box s={[2.9, 0.05, 1.9]} color="#9aa3b5" position={[0, 0.03, 0]} />
        <Box s={[2.9, 0.06, 0.12]} color="#ffd400" position={[0, 0.05, 0.75]} />
        <Car position={[-0.6, 0.05, -0.15]} rotation={[0, Math.PI / 2, 0]} color="#4fa3e3" />
        <Sign text="家長接送區" h={0.34} post={1.2} position={[1, 0, 0.95]} bg="#ffd400" fg="#1c2a4a" />
        <Person position={[0.75, 0, 1.25]} shirt="#3bb38a" />
        <Person position={[0.45, 0, 1.3]} shirt="#ff6f61" kid />
      </group>
      <Tree position={at(300, 5.6)} />
      <Tree position={at(150, 5.8)} kind="round" color="#5cc25a" />
      <Tree position={at(190, 5.3)} s={0.9} />
      <Tree position={at(0, 5.9)} kind="round" s={0.8} color="#4fb85c" />
      <Flowers position={at(48, 5.6)} rotation={[0, faceOut(48), 0]} />
      <Flag position={at(100, 6.3)} color="#ffd447" />
      <Flag position={at(60, 6.4)} color="#4aa8ff" />
      <Lamp position={at(106, 5.9)} />
    </group>
  );
}

/* ---------- 第 2 站：老師與保健室守護島 ---------- */
function Guardian() {
  return (
    <group>
      <Building position={at(56, 4.5)} rotation={[0, faceOut(56), 0]} w={2.8} d={1.4} h={1.5} roof="#4e8fd9" color="#fff6e6" windows={4}>
        <Sign text="教務處" h={0.3} position={[-0.8, 1.2, 0.74]} bg="#4e8fd9" fg="#ffffff" />
        <Sign text="學務處" h={0.3} position={[0.8, 1.2, 0.74]} bg="#2f6fc0" fg="#ffffff" />
      </Building>
      <Building position={at(124, 4.5)} rotation={[0, faceOut(124), 0]} w={2.1} d={1.5} h={1.3} roof="#ff8a7a" color="#ffffff" windows={2}>
        <Box s={[0.5, 0.14, 0.05]} color="#e8392f" position={[0, 1.95, 0.5]} />
        <Box s={[0.14, 0.5, 0.05]} color="#e8392f" position={[0, 1.95, 0.5]} />
        <Sign text="健康中心" h={0.28} position={[0, 0.98, 0.77]} bg="#e8392f" fg="#ffffff" />
      </Building>
      {/* 迷路求助點 */}
      <group position={at(91, 5.4)} rotation={[0, faceOut(91), 0]}>
        <Sign text="迷路了？找老師幫忙" h={0.3} post={1.25} position={[0, 0, -0.3]} bg="#ffffff" fg="#1c2a4a" border="#ffa41b" />
        <Person position={[-0.35, 0, 0.3]} vest="#ffa41b" />
        <Person position={[0.2, 0, 0.45]} shirt="#5fd068" kid rotation={[0, -0.6, 0]} />
      </group>
      <Bench position={at(152, 5.5)} rotation={[0, faceOut(152), 0]} />
      <Tree position={at(196, 5.2)} kind="round" color="#4fb85c" />
      <Tree position={at(10, 5.7)} s={0.85} />
      <Tree position={at(300, 4.6)} kind="round" />
      <Flowers position={at(250, 4.4)} rotation={[0, faceOut(70), 0]} colors={['#ff5a8a', '#ffffff', '#ffd447']} />
      <Lamp position={at(30, 4.6)} />
    </group>
  );
}

/* ---------- 第 3 站：多元社團轉乘樞紐 ---------- */
function ClubHub() {
  return (
    <group>
      {/* 鐘塔 */}
      <group position={at(262, 4.8)} rotation={[0, faceOut(82), 0]}>
        <Box s={[1, 3.6, 1]} color="#fff3dc" position={[0, 1.8, 0]} />
        <mesh geometry={G.cone4} material={mat('#8a6cff')} scale={[1.3, 1.1, 1.3]} position={[0, 4.15, 0]} />
        <mesh geometry={G.cyl8} material={mat('#ffffff')} scale={[0.36, 0.06, 0.36]} rotation={[Math.PI / 2, 0, 0]} position={[0, 2.9, 0.52]} />
        <Box s={[0.05, 0.26, 0.03]} color="#1c2a4a" position={[0, 2.98, 0.56]} />
        <Box s={[0.2, 0.05, 0.03]} color="#1c2a4a" position={[0.08, 2.9, 0.56]} />
      </group>
      {/* 轉乘指示牌 */}
      <group position={at(104, 3.5)} rotation={[0, faceOut(104), 0]}>
        <mesh geometry={G.cyl6} material={mat('#56607a')} scale={[0.06, 2, 0.06]} position={[0, 1, 0]} />
        <Sign text="→ 教室學習線　第 4 站" h={0.3} position={[0, 1.75, 0]} bg={lines.learn.color} fg={lines.learn.text} />
        <Sign text="→ 安全生活線　第 5 站" h={0.3} position={[0, 1.33, 0]} bg={lines.safe.color} fg={lines.safe.text} />
      </group>
      {/* 球類社 */}
      <group position={at(66, 5.7)} rotation={[0, faceOut(66), 0]}>
        <Box s={[1.4, 0.07, 0.07]} color="#ffffff" position={[0, 0.8, -0.3]} />
        <Box s={[0.07, 0.8, 0.07]} color="#ffffff" position={[-0.7, 0.4, -0.3]} />
        <Box s={[0.07, 0.8, 0.07]} color="#ffffff" position={[0.7, 0.4, -0.3]} />
        <mesh geometry={G.ico1} material={mat('#ffffff')} scale={0.17} position={[0.2, 0.17, 0.35]} />
        <Person position={[-0.3, 0, 0.5]} shirt="#ff6f61" kid />
        <Sign text="球類" h={0.26} post={0.6} position={[0.85, 0, 0.4]} bg="#ff6f61" fg="#fff" />
      </group>
      {/* 音樂社 */}
      <group position={at(126, 5.6)} rotation={[0, faceOut(126), 0]}>
        <Box s={[1.2, 0.8, 0.45]} color="#3a2c4f" position={[0, 0.4, -0.1]} />
        <Box s={[1.1, 0.06, 0.25]} color="#ffffff" position={[0, 0.66, 0.2]} />
        {[-0.4, -0.2, 0.1, 0.3].map((x) => (
          <Box key={x} s={[0.07, 0.06, 0.15]} color="#1c1c1c" position={[x, 0.7, 0.16]} />
        ))}
        <Person position={[0, 0, 0.65]} shirt="#4aa8ff" kid rotation={[0, Math.PI, 0]} />
        <Sign text="音樂" h={0.26} post={0.6} position={[0.85, 0, 0.3]} bg="#4aa8ff" fg="#fff" />
      </group>
      {/* 美勞社 */}
      <group position={at(156, 5.4)} rotation={[0, faceOut(156), 0]}>
        <Box s={[0.05, 1.2, 0.05]} color="#a0703f" position={[-0.3, 0.6, 0]} rotation={[0, 0, 0.15]} />
        <Box s={[0.05, 1.2, 0.05]} color="#a0703f" position={[0.3, 0.6, 0]} rotation={[0, 0, -0.15]} />
        <Box s={[0.85, 0.65, 0.04]} color="#ffffff" position={[0, 0.85, 0.05]} />
        <Box s={[0.3, 0.25, 0.02]} color="#ffd447" position={[-0.15, 0.95, 0.08]} />
        <Box s={[0.25, 0.2, 0.02]} color="#5fd068" position={[0.17, 0.75, 0.08]} />
        <Sign text="美勞" h={0.26} post={0.6} position={[0.75, 0, 0.3]} bg="#ffa41b" fg="#3a2400" />
      </group>
      {/* 積木程式社 */}
      <group position={at(230, 5.6)} rotation={[0, faceOut(50), 0]}>
        {[['#ff5a5a', 0, 0], ['#ffd93f', 0.42, 0], ['#4aa8ff', 0.2, 0.4], ['#5fd068', -0.4, 0], ['#8a6cff', -0.2, 0.4], ['#ff9f3f', 0, 0.8]].map(([c, x, y]) => (
          <Box key={c} s={[0.38, 0.38, 0.38]} color={c} position={[x, 0.19 + y, 0]} />
        ))}
        <Sign text="積木程式" h={0.26} post={0.6} position={[0.9, 0, 0.3]} bg="#8a6cff" fg="#fff" />
      </group>
      {/* 扯鈴社 */}
      <group position={at(296, 5.3)} rotation={[0, faceOut(116), 0]}>
        <Person position={[0, 0, 0]} shirt="#5fd068" kid />
        <group position={[0.35, 0.55, 0.3]} rotation={[0, 0, Math.PI / 2]}>
          <mesh geometry={G.cone6} material={mat('#ff5a8a')} scale={[0.14, 0.18, 0.14]} position={[0, 0.09, 0]} />
          <mesh geometry={G.cone6} material={mat('#ff5a8a')} scale={[0.14, 0.18, 0.14]} position={[0, -0.09, 0]} rotation={[Math.PI, 0, 0]} />
        </group>
        <Sign text="扯鈴" h={0.26} post={0.6} position={[-0.7, 0, 0.2]} bg="#5fd068" fg="#123" />
      </group>
      <Tree position={at(200, 6.6)} kind="round" color="#4fb85c" />
      <Tree position={at(320, 6.4)} s={0.9} />
      <Tree position={at(90, 6.8)} s={0.8} />
      {[40, 180, 250, 345].map((d, i) => (
        <Flag key={d} position={at(d, 7.2)} color={RAINBOW[(i * 2) % 6]} />
      ))}
    </group>
  );
}

/* ---------- 第 4 站：一年級教室與故事圖書島 ---------- */
function Classroom() {
  const doors = [-1.4, 0, 1.4];
  return (
    <group>
      <group position={at(75, 4.4)} rotation={[0, faceOut(75), 0]}>
        <Box s={[4.4, 1.6, 1.5]} color="#fff1d6" position={[0, 0.8, 0]} />
        <mesh geometry={G.cone4} material={mat('#ffa41b')} scale={[4.7, 0.8, 1.8]} position={[0, 2, 0]} />
        <Box s={[4.6, 0.08, 0.7]} color="#e8d6b5" position={[0, 0.04, 1.05]} />
        {doors.map((x, i) => (
          <group key={x} position={[x, 0, 0.77]}>
            <Box s={[0.45, 0.8, 0.04]} color="#5aa0e8" position={[0, 0.4, 0]} />
            <Sign text={`10${i + 1}`} h={0.24} position={[0, 1.1, 0.02]} bg="#1c2a4a" fg="#ffffff" />
            <Box s={[0.36, 0.36, 0.04]} color="#bfe6ff" lit position={[0.62, 0.95, 0]} />
          </group>
        ))}
        <Person position={[-0.7, 0, 1.15]} shirt="#ff8fb1" kid />
        <Person position={[0.75, 0, 1.2]} shirt="#4aa8ff" kid rotation={[0, 0.6, 0]} />
      </group>
      {/* 洗手間與飲水機 */}
      <group position={at(194, 5.1)} rotation={[0, faceOut(14), 0]}>
        <Box s={[1.7, 1.2, 1.1]} color="#e9f6ff" position={[0, 0.6, 0]} />
        <Box s={[1.2, 0.18, 0.04]} color="#d6efff" lit position={[0, 1.05, 0.56]} />
        <Box s={[1.85, 0.12, 1.25]} color="#7fa8c9" position={[0, 1.26, 0]} />
        <Sign text="男" h={0.32} position={[-0.42, 0.85, 0.57]} bg="#2f7fe0" fg="#ffffff" />
        <Sign text="女" h={0.32} position={[0.42, 0.85, 0.57]} bg="#e8475a" fg="#ffffff" />
      </group>
      <group position={at(176, 4.1)} rotation={[0, faceOut(-4), 0]}>
        <Box s={[0.45, 0.75, 0.35]} color="#c9d7e6" position={[0, 0.37, 0]} />
        <Box s={[0.35, 0.06, 0.25]} color="#69c8f2" position={[0, 0.77, 0]} />
        <Sign text="飲水機" h={0.22} position={[0, 1.05, 0]} bg="#69c8f2" fg="#06324a" />
      </group>
      {/* 故事圖書館 */}
      <Building position={at(228, 4.7)} rotation={[0, faceOut(48), 0]} w={2.5} d={1.8} h={1.5} roof="#5a7be0" color="#eef6ff" windows={2}>
        <group position={[0, 2.45, 0]}>
          <Box s={[0.8, 0.06, 0.6]} color="#ffffff" position={[-0.38, 0, 0]} rotation={[0, 0, 0.35]} />
          <Box s={[0.8, 0.06, 0.6]} color="#ffffff" position={[0.38, 0, 0]} rotation={[0, 0, -0.35]} />
        </group>
        <Sign text="故事圖書館" h={0.28} position={[0, 1.2, 0.93]} bg="#5a7be0" fg="#ffffff" />
      </Building>
      <group position={at(258, 5.3)}>
        {['#ff5a5a', '#ffd93f', '#4aa8ff', '#5fd068'].map((c, i) => (
          <Box key={c} s={[0.5, 0.1, 0.36]} color={c} position={[0, 0.05 + i * 0.1, 0]} rotation={[0, i * 0.2, 0]} />
        ))}
        <Person position={[0.55, 0, 0.2]} shirt="#ffa41b" kid rotation={[0, -0.8, 0]} />
      </group>
      <Bench position={at(128, 5.6)} rotation={[0, faceOut(128), 0]} />
      <Tree position={at(300, 5.7)} s={0.9} />
      <Tree position={at(285, 4.6)} kind="round" color="#5cc25a" />
      <Tree position={at(0, 6)} s={0.85} />
    </group>
  );
}

/* ---------- 第 5 站：安全動線與無障礙島 ---------- */
function guideSegments(points) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, , z1] = points[i];
    const [x2, , z2] = points[i + 1];
    const len = Math.hypot(x2 - x1, z2 - z1);
    out.push({ key: i, pos: [(x1 + x2) / 2, 0, (z1 + z2) / 2], len: len + 0.3, rot: -Math.atan2(z2 - z1, x2 - x1) });
  }
  return out;
}
const GUIDE = guideSegments([at(172, 4.7), at(128, 2.5), at(230, 0.9), at(292, 2.2), at(302, 3.7), at(328, 6.2)]);

function Wheelchair(props) {
  return (
    <group {...props}>
      <mesh geometry={G.cyl8} material={mat('#2b2f3a')} scale={[0.26, 0.05, 0.26]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.26, 0.2]} />
      <mesh geometry={G.cyl8} material={mat('#2b2f3a')} scale={[0.26, 0.05, 0.26]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.26, -0.2]} />
      <Box s={[0.36, 0.06, 0.36]} color="#4aa8ff" position={[0, 0.42, 0]} />
      <Box s={[0.06, 0.36, 0.36]} color="#4aa8ff" position={[-0.16, 0.62, 0]} />
      <mesh geometry={G.body} material={mat('#ff9f3f')} scale={[1, 0.8, 1]} position={[-0.04, 0.68, 0]} />
      <mesh geometry={G.ico} material={mat('#f6d2b0')} scale={0.17} position={[-0.04, 1.02, 0]} />
    </group>
  );
}

function Safety() {
  return (
    <group>
      {/* 高對比引導線：黑底黃線 */}
      {GUIDE.map((g) => (
        <group key={g.key} position={g.pos} rotation={[0, g.rot, 0]}>
          <Box s={[g.len, 0.03, 0.5]} color="#1c1c1c" position={[0, 0.015, 0]} />
          <Box s={[g.len, 0.05, 0.3]} color="#ffd400" position={[0, 0.03, 0]} />
        </group>
      ))}
      {/* 無障礙斜坡 */}
      <group position={at(156, 4.6)} rotation={[0, faceOut(156), 0]}>
        <Box s={[1.7, 0.55, 1.7]} color="#e7dccb" position={[1.3, 0.27, 0]} />
        <Box s={[2.5, 0.12, 1.1]} color="#cfc4b2" position={[-0.65, 0.27, 0]} rotation={[0, 0, 0.22]} />
        <Box s={[2.5, 0.06, 0.06]} color="#ffd400" position={[-0.65, 0.72, 0.55]} rotation={[0, 0, 0.22]} />
        <Box s={[2.5, 0.06, 0.06]} color="#ffd400" position={[-0.65, 0.72, -0.55]} rotation={[0, 0, 0.22]} />
        <Wheelchair position={[-0.5, 0.24, 0]} rotation={[0, 0, 0.22]} />
        <Sign text="無障礙斜坡" h={0.28} post={0.9} position={[1.3, 0.55, 0.4]} bg="#2f7fe0" fg="#ffffff" />
      </group>
      {/* 走廊慢慢走 */}
      <group position={at(94, 5.4)} rotation={[0, faceOut(94), 0]}>
        <Box s={[3, 0.08, 1]} color="#ffffff" position={[0, 1.5, 0]} />
        {[-1.4, 0, 1.4].map((x) => (
          <mesh key={x} geometry={G.cyl6} material={mat('#56607a')} scale={[0.05, 1.5, 0.05]} position={[x, 0.75, 0.45]} />
        ))}
        <Box s={[3, 0.03, 1]} color="#e7dccb" position={[0, 0.02, 0]} />
        <Sign text="走廊慢慢走，不奔跑" h={0.26} position={[0, 1.28, 0.5]} bg="#1fae74" fg="#ffffff" />
        <Person position={[-0.9, 0.02, 0]} shirt="#ff6f61" kid rotation={[0, Math.PI / 2, 0]} />
        <Person position={[-0.3, 0.02, 0]} shirt="#ffd447" kid rotation={[0, Math.PI / 2, 0]} />
        <Person position={[0.3, 0.02, 0]} shirt="#4aa8ff" kid rotation={[0, Math.PI / 2, 0]} />
      </group>
      {/* 防災集合廣場 */}
      <group position={at(302, 3.8)}>
        <mesh geometry={G.cyl8} material={mat('#f4ead6')} scale={[1.8, 0.05, 1.8]} position={[0, 0.03, 0]} />
        <mesh geometry={new THREE.TorusGeometry(1.55, 0.07, 3, 16)} material={mat('#1fae74')} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.07, 0]} />
        {[-0.5, 0, 0.5].map((x) =>
          [-0.3, 0.3].map((z) => <Person key={`${x}${z}`} position={[x, 0.05, z]} shirt={z < 0 ? '#ff8fb1' : '#5aa0e8'} kid rotation={[0, Math.PI, 0]} />),
        )}
        <Person position={[0, 0.05, -1.1]} vest="#ffa41b" />
        <Sign text="防災集合廣場" h={0.3} post={1.3} position={[1.25, 0, 0.9]} rotation={[0, 0.5, 0]} bg="#1fae74" fg="#ffffff" />
      </group>
      {/* 瀑布觀景台 */}
      <group position={at(330, 7.1)} rotation={[0, faceOut(330), 0]}>
        <Box s={[2, 0.15, 1.7]} color="#c98a4b" position={[0, 0, 0]} />
        <Box s={[2, 0.5, 0.06]} color="#ffffff" position={[0, 0.32, 0.82]} />
        <Box s={[0.06, 0.5, 1.7]} color="#ffffff" position={[-0.98, 0.32, 0]} />
        <Box s={[0.06, 0.5, 1.7]} color="#ffffff" position={[0.98, 0.32, 0]} />
        <Person position={[-0.3, 0.07, 0.3]} shirt="#7c6cf0" />
        <Person position={[0.15, 0.07, 0.35]} shirt="#5fd068" kid />
        <Sign text="瀑布觀景台" h={0.26} post={1} position={[0, 0, -0.75]} bg="#ffffff" fg="#1c2a4a" border="#4aa8ff" />
      </group>
      <Tree position={at(250, 6)} />
      <Tree position={at(18, 6.2)} kind="round" s={0.9} color="#5cc25a" />
      <Tree position={at(186, 6.2)} s={0.85} />
      <Lamp position={at(60, 5.6)} />
    </group>
  );
}

export const PROPS = { s1: Welcome, s2: Guardian, s3: ClubHub, s4: Classroom, s5: Safety };
