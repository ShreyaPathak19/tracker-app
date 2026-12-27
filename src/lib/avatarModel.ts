/* A small low-poly figure built in code, so it can be turned a full 360°. */

type Vec = [number, number, number];
type Colour = [number, number, number];

export interface Face {
  points: Vec[];
  /** Points away from the body, used to hide the far side and to shade. */
  normal: Vec;
  colour: Colour;
  /** Index of a point whose edge to the next one gets orange piping. */
  piping?: number;
}

/** One horizontal slice: height, half width, half depth, centre x and z. */
type Ring = [y: number, rx: number, rz: number, x?: number, z?: number];

const SKIN: Colour = [222, 158, 118];
const HAIR: Colour = [48, 40, 42];
const BEARD: Colour = [66, 48, 42];
const TANK: Colour = [62, 65, 75];
const PANTS: Colour = [46, 49, 58];
const SHOE: Colour = [30, 31, 37];
const EYE: Colour = [235, 228, 220];
const IRIS: Colour = [40, 28, 24];
export const ORANGE: Colour = [255, 87, 8];

const SIDES = 12;

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function face(points: Vec[], inside: Vec, colour: Colour, piping?: number): Face {
  const [a, b, c] = [points[0], points[1], points[2]];
  const u = sub(b, a);
  const v = sub(c, a);
  let n: Vec = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const centre = points.reduce<Vec>((s, p) => [s[0] + p[0] / points.length, s[1] + p[1] / points.length, s[2] + p[2] / points.length], [0, 0, 0]);
  if (dot(n, sub(centre, inside)) < 0) n = [-n[0], -n[1], -n[2]];
  const length = Math.hypot(...n) || 1;
  return { points, normal: [n[0] / length, n[1] / length, n[2] / length], colour, piping };
}

/** Joins the rings into a closed shape. `side` 0 faces his left, 3 faces front. */
function loft(rings: Ring[], colour: Colour | ((ring: number, side: number) => Colour), pipingSide?: number): Face[] {
  const paint = typeof colour === 'function' ? colour : () => colour;
  const loops = rings.map(([y, rx, rz, x = 0, z = 0]) =>
    Array.from({ length: SIDES }, (_, i): Vec => {
      const a = (i / SIDES) * Math.PI * 2;
      return [x + rx * Math.cos(a), y, z + rz * Math.sin(a)];
    }),
  );
  const centre = ([y, , , x = 0, z = 0]: Ring): Vec => [x, y, z];
  const faces: Face[] = [];
  for (let r = 0; r < loops.length - 1; r += 1) {
    const [c1, c2] = [centre(rings[r]), centre(rings[r + 1])];
    const inside: Vec = [(c1[0] + c2[0]) / 2, (c1[1] + c2[1]) / 2, (c1[2] + c2[2]) / 2];
    for (let i = 0; i < SIDES; i += 1) {
      const j = (i + 1) % SIDES;
      faces.push(face([loops[r][i], loops[r + 1][i], loops[r + 1][j], loops[r][j]], inside, paint(r, i), i === pipingSide ? 0 : j === pipingSide ? 2 : undefined));
    }
  }
  const last = loops.length - 1;
  faces.push(face(loops[0], centre(rings[1]), paint(0, 0)));
  faces.push(face(loops[last], centre(rings[last - 1]), paint(last - 1, 0)));
  return faces;
}

/** A flat detail on the front or back (eyes, mouth, logo). */
function patch(x: number, y: number, z: number, w: number, h: number, colour: Colour, diamond = false): Face {
  const points: Vec[] = diamond
    ? [[x, y + h, z], [x + w, y, z], [x, y - h, z], [x - w, y, z]]
    : [[x - w, y + h, z], [x + w, y + h, z], [x + w, y - h, z], [x - w, y - h, z]];
  return face(points, [x, y, z - Math.sign(z)], colour);
}

/** A narrow band following a path (the eyebrows). */
function band(path: Vec[], half: Vec, colour: Colour): Face[] {
  const [hx, hy, hz] = half;
  return path.slice(1).map((b, i) => {
    const a = path[i];
    const points: Vec[] = [
      [a[0] - hx, a[1] - hy, a[2] - hz],
      [a[0] + hx, a[1] + hy, a[2] + hz],
      [b[0] + hx, b[1] + hy, b[2] + hz],
      [b[0] - hx, b[1] - hy, b[2] - hz],
    ];
    return face(points, [0, (a[1] + b[1]) / 2 - (hz ? 6 : 0), 0], colour);
  });
}

function head(): Face[] {
  // Rings from the chin up; sides 0–5 are the front half.
  const paint = (ring: number, side: number) => {
    const edge = side === 0 || side === 5;
    if (ring >= 4) return HAIR;
    if (side >= 6) return ring >= 1 ? HAIR : SKIN;
    if (ring <= 1) return BEARD;
    if (ring === 2) return edge ? BEARD : SKIN;
    return edge ? HAIR : SKIN;
  };
  const faces = loft(
    [[170, 6, 7], [174, 8.5, 9.5], [179, 9.8, 10.6], [183, 10.5, 11], [191, 10.5, 11.2],
      // Voluminous hair swept up and to one side.
      [197, 11.6, 12.2, 0.2, 0.4], [203, 10.8, 11.8, 1.2, 1.4], [207, 6.5, 7.5, 2.4, 2.2]],
    paint,
  );
  faces.push(patch(0, 176.2, 11.4, 2.4, 0.7, [176, 106, 92])); // lips
  faces.push(patch(0, 178.4, 11.7, 3.6, 0.9, BEARD)); // moustache
  // A straight nose that stands out from the face.
  const [bridge, tip, left, right]: Vec[] = [[0, 187, 11.3], [0, 180.6, 14], [-2, 180, 11.2], [2, 180, 11.2]];
  faces.push(face([bridge, tip, left], [0, 182, 10], [226, 163, 122]));
  faces.push(face([bridge, right, tip], [0, 182, 10], [214, 150, 112]));
  faces.push(face([left, tip, right], [0, 183, 11], [186, 126, 94]));
  for (const s of [-1, 1]) {
    faces.push(patch(s * 4.3, 184.8, 11.4, 2, 1, EYE), patch(s * 4.1, 184.8, 11.6, 0.9, 0.9, IRIS));
    // Thick, slightly angled eyebrows.
    faces.push(...band([[s * 1.8, 188, 11.8], [s * 4.8, 188.4, 11.8], [s * 7.4, 187.6, 10.8]], [0, 0.65, 0], HAIR));
    faces.push(...loft([[180, 1, 1.8, s * 10.8], [187, 1.4, 2.2, s * 11]], SKIN)); // ears
  }
  return faces;
}

/** Widens rings; with `spread` the part also moves out from the centre line. */
const grow = (rings: Ring[], k: number, spread = 1): Ring[] => rings.map(([y, rx, rz, x = 0, z = 0]) => [y, rx * k, rz * k, x * spread, z]);

/** The figure at a level: slimmer at 1, broader each level up to 9. */
export function figure(level: number): Face[] {
  const bulk = 0.86 + Math.min(Math.max(level, 1) - 1, 8) * 0.035;
  const legs = Math.sqrt(bulk);
  const faces: Face[] = head();
  faces.push(...loft(grow([[161, 6.5, 6.5], [172, 5.5, 5.5]], legs), SKIN));

  faces.push(...loft(grow([[112, 15, 10], [126, 14, 9.5]], legs).concat(grow([[141, 19, 12], [153, 23, 12.5], [160, 21, 10.5], [165, 8, 6.5]], bulk)), TANK));
  faces.push(patch(9, 149, 12.5 * bulk + 0.8, 2.8, 2.8, ORANGE, true));
  faces.push(...loft([[96, 13, 9.5], [105, 17, 11], [113, 15.5, 10.3]], PANTS));

  for (const s of [-1, 1]) {
    const outer = s === 1 ? 0 : SIDES / 2;
    const arm = (rings: Ring[]) => grow(rings, bulk, bulk);
    faces.push(...loft(arm([[137, 5.5, 5.5, s * 27], [150, 8, 8, s * 25], [159, 7, 7, s * 22], [162, 3, 4, s * 19]]), SKIN));
    faces.push(...loft(arm([[125, 4.4, 4.4, s * 30], [133, 5.6, 5.8, s * 28.5], [141, 5.4, 5.4, s * 26.5]]), SKIN));
    faces.push(...loft(arm([[95, 3, 3, s * 33.5], [110, 4.8, 4.8, s * 32], [126, 4.4, 4.4, s * 30]]), SKIN));
    faces.push(...loft(arm([[82, 2, 3, s * 34], [88, 3, 4.5, s * 34], [96, 3, 3.2, s * 33.5]]), SKIN));
    faces.push(...loft(grow([[54, 6, 6.5, s * 10], [75, 7.2, 7.8, s * 9.5], [102, 8.8, 9.8, s * 8]], legs), PANTS, outer));
    faces.push(...loft(grow([[14, 4.2, 4.2, s * 11], [38, 6, 6.2, s * 10.5], [54, 6, 6.5, s * 10]], legs), PANTS, outer));
    faces.push(...loft([[7, 3.3, 3.3, s * 11], [15, 3.6, 3.6, s * 11]], SKIN));
    faces.push(...loft([[0, 6, 10.5, s * 11.5, 3], [5, 6, 10, s * 11.5, 3], [10, 4.2, 5.5, s * 11, 0.5]], SHOE));
    faces.push(...loft([[0, 6.4, 11, s * 11.5, 3], [1.8, 6.4, 11, s * 11.5, 3]], [210, 205, 195]));
  }
  return faces;
}
