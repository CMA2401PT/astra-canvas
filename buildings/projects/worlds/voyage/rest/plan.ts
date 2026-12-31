/**
 * 悬弧亭 · Neon
 *
 * 球尚未落，五道弧停在半空，
 * 不接门扉，不候问句，不留行踪。
 * 踏阶微亮，离步即灭，
 * 唯有铜栅疏影，在无字黑石上缓移。
 */

type Mat =
  | 'tuff'
  | 'birch'
  | 'glass'
  | 'lamp'
  | 'verdigris'
  | 'slate'
  | 'copper'
  | 'ivory'
  | 'shade';

interface ArcStep {
  x: number;
  y: number;
  z: number;
  lit?: boolean;
  under?: Mat;
}

export function suspended(
  draw: (x: number, y: number, z: number, key: string) => void
): [number, number, number][] {
  const copperRoots = new Set(['-3,-4', '2,-4', '4,-5', '5,2', '1,2']);
  const floorLamps = new Set(['-4,-3', '2,-3', '5,-4', '5,3', '0,3']);

  // 地面 y = 0：13×13 基准，临海（-X/+Z）按 45° 斜切留出水畔石沿与中心无字黑石板
  for (let x = -6; x <= 6; x++) {
    for (let z = -6; z <= 6; z++) {
      const diag = z - x;
      if (diag > 8) continue;

      const id = `${x},${z}`;
      let key: Mat = 'birch';

      const onBack = z === -6 && (x <= -2 || x >= 2);
      const onEntryEdge = z === -6 && (x === -1 || x === 1);
      const onLeft = x === -6 && z <= -1;
      const onRight = x === 6;
      const onFront = z === 6 && x >= 1;

      if (onBack || onEntryEdge || onLeft || onRight || onFront) {
        key = 'tuff';
      } else if (diag === 5) {
        key = 'shade';
      } else if (diag >= 6) {
        key = 'tuff';
      } else if (x >= -3 && x <= -1 && z >= -1 && z <= 1) {
        key = 'slate';
      } else if (copperRoots.has(id)) {
        key = 'copper';
      } else if (floorLamps.has(id)) {
        key = 'lamp';
      }

      draw(x, 0, z, key);
    }
  }

  // 半开放凝灰岩围墙（y = 1..6），留出 (0, 1, -6) 入口净空与临海 45° 缺口
  for (let x = -6; x <= 6; x++) {
    for (let z = -6; z <= 6; z++) {
      const onBack = z === -6;
      const onLeft = x === -6 && z <= -1;
      const onRight = x === 6;
      const onFront = z === 6 && x >= 1;
      if (!onBack && !onLeft && !onRight && !onFront) continue;

      const isEntry = z === -6 && x >= -1 && x <= 1;
      const isPier = (x === -6 && z === -1) || (x === 1 && z === 6);

      for (let y = 1; y <= 6; y++) {
        if (isEntry) {
          if (y <= 4) continue;
          draw(x, y, z, y === 5 ? 'copper' : 'ivory');
          continue;
        }

        if (y === 6) {
          draw(x, y, z, 'ivory');
          continue;
        }

        if (isPier && y === 5) {
          draw(x, y, z, 'copper');
          continue;
        }

        const rightClerestory =
          onRight && y === 4 && (z === -2 || z === -1 || z === 1 || z === 2);
        const leftSlit = onLeft && z === -4 && y >= 2 && y <= 4;
        const frontSlit = onFront && (x === 3 || x === 4) && (y === 3 || y === 4);
        if (rightClerestory || leftSlit || frontSlit) {
          draw(x, y, z, 'glass');
          continue;
        }

        const groove =
          (onRight && (z === -3 || z === 0 || z === 3)) ||
          (onBack && (x === -4 || x === 4)) ||
          (onLeft && z === -2) ||
          (onFront && x === 2);
        const jambAccent = onBack && (x === -2 || x === 2) && (y === 1 || y === 4);

        draw(x, y, z, jambAccent ? 'copper' : groove ? 'shade' : 'tuff');
      }
    }
  }

  // 临海 45° 顶部斜梁与稀疏氧化铜垂栅
  for (let x = -6; x <= 0; x++) {
    draw(x, 6, x + 6, 'tuff');
    if (x >= -5) {
      draw(x, 6, x + 5, 'ivory');
    }
  }

  const bars: [number, number, number][] = [
    [-5, 0, 4],
    [-4, 1, 5],
    [-3, 2, 3],
    [-2, 3, 5],
    [-1, 4, 4],
    [0, 5, 3],
  ];
  for (const [x, z, bottomY] of bars) {
    for (let y = bottomY; y <= 5; y++) {
      draw(x, y, z, 'verdigris');
    }
  }

  // 五条错落的悬挑细弧阶：各阶一格踩亮点，底肋嵌白玻璃与海晶灯，皆止于半空
  const arcs: ArcStep[][] = [
    // 弧一：西侧低弧（y = 1 -> 2）
    [
      { x: -3, y: 1, z: -4, lit: true },
      { x: -4, y: 1, z: -4 },
      { x: -4, y: 2, z: -3, under: 'glass' },
      { x: -5, y: 2, z: -3 },
      { x: -5, y: 2, z: -2, lit: true },
    ],
    // 弧二：中东折弧（y = 1 -> 2 -> 3）
    [
      { x: 2, y: 1, z: -4, lit: true },
      { x: 2, y: 2, z: -3, lit: true, under: 'glass' },
      { x: 2, y: 2, z: -2 },
      { x: 1, y: 3, z: -2, under: 'lamp' },
      { x: 1, y: 3, z: -1, lit: true, under: 'glass' },
    ],
    // 弧三：东侧主悬弧（y = 1 -> 2 -> 3 -> 4）
    [
      { x: 4, y: 1, z: -5, lit: true },
      { x: 5, y: 1, z: -5 },
      { x: 5, y: 2, z: -4, lit: true, under: 'glass' },
      { x: 5, y: 2, z: -3 },
      { x: 5, y: 3, z: -2, under: 'lamp' },
      { x: 4, y: 3, z: -2, lit: true, under: 'glass' },
      { x: 4, y: 4, z: -1, under: 'lamp' },
      { x: 4, y: 4, z: 0, under: 'glass' },
      { x: 3, y: 4, z: 0, lit: true },
    ],
    // 弧四：前东扬弧（y = 1 -> 2 -> 3）
    [
      { x: 5, y: 1, z: 2, lit: true },
      { x: 5, y: 2, z: 3, lit: true, under: 'glass' },
      { x: 4, y: 2, z: 3 },
      { x: 4, y: 3, z: 4, under: 'lamp' },
      { x: 3, y: 3, z: 4, under: 'glass' },
      { x: 2, y: 3, z: 4, lit: true },
    ],
    // 弧五：临海低悬弧（y = 1 -> 2）
    [
      { x: 1, y: 1, z: 2, lit: true },
      { x: 0, y: 1, z: 2 },
      { x: 0, y: 2, z: 3, under: 'glass' },
      { x: -1, y: 2, z: 3, lit: true },
    ],
  ];

  const lights: [number, number, number][] = [];
  for (const arc of arcs) {
    for (const s of arc) {
      if (s.under) {
        draw(s.x, s.y - 1, s.z, s.under);
      }
      draw(s.x, s.y, s.z, s.lit ? 'ivory' : 'birch');
      if (s.lit) {
        lights.push([s.x, s.y, s.z]);
      }
    }
  }

  return lights;
}
