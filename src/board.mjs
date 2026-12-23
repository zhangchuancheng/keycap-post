// All distances are key pitches. The three offsets follow the stagger of an ANSI board.
export const ROWS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
export const KEYS = ROWS.join('');
export const CELLS = Object.freeze(Object.fromEntries(ROWS.flatMap((row, r) =>
  [...row].map((k, i) => [k, {
    k, r, i, x: i + [0, .5, .75, 1.25][r] - 4.75, z: r - 1.5,
  }])
)));
export const positions = Object.values(CELLS);

function adjacent(a, b) {
  return a.r === b.r ? Math.abs(a.i - b.i) === 1 :
    Math.abs(a.r - b.r) === 1 && Math.abs(a.x - b.x) < 1;
}
export const NEAR = Object.fromEntries(positions.map(a =>
  [a.k, positions.filter(b => adjacent(a, b)).map(b => b.k)]));
export const FAR = Object.fromEntries([...KEYS].map(k =>
  [k, [...new Set(NEAR[k].flatMap(j => NEAR[j]))].filter(j => j !== k && !NEAR[k].includes(j))]));

export function codeToKey(code) {
  const hit = /^(?:Key([A-Z])|(?:Digit|Numpad)([0-9]))$/.exec(code);
  return hit ? hit[1] || hit[2] : null;
}
export function direction(from, to) {
  const a = CELLS[from], b = CELLS[to];
  return Math.atan2(b.z - a.z, b.x - a.x);
}

const defaults = {
  walls: '', glass: '', button: '', gate: '', portals: '', wind: {}, high: '', low: '', spring: false,
};

export function boardOf(description) {
  const b = { ...defaults, ...description };
  const seen = new Set();
  for (const group of [b.start, b.mail, b.stamp, b.walls, b.glass, b.button, b.gate,
    b.portals, Object.keys(b.wind).join(''), b.high, b.low]) {
    if (typeof group !== 'string') throw Error('Expected a key list');
    for (const k of group) {
      if (!CELLS[k]) throw Error('Unknown key ' + k);
      if (seen.has(k)) throw Error('Two uses of key ' + k);
      seen.add(k);
    }
  }
  if (b.start.length !== 1 || b.mail.length < 1 || b.stamp.length !== 1)
    throw Error('Missing start, addresses or stamp');
  if (b.glass.length > 14 || b.portals.length % 2 || !!b.gate !== !!b.button)
    throw Error('Incomplete mechanism');
  b.frag = Object.fromEntries([...b.glass].map((k,i) => [k, 1 << i]));
  b.exit = Object.fromEntries([...b.portals].map((k,i) => [k, b.portals[i ^ 1]]));
  for (const [k, out] of Object.entries(b.wind)) {
    if (!CELLS[out] || b.walls.includes(out) || b.portals.includes(out) || out === k || b.wind[out])
      throw Error('Invalid wind exit ' + k + ' / ' + out);
  }
  return b;
}

export function start(b) {
  return { at: b.start, next: 0, stamp: false, broken: 0, on: false, beat: 0, jumped: false };
}
export const complete = (b, s) => s.next === b.mail.length;
export const canFly = (b, s) => b.spring && !s.jumped;
export function obstacle(b, s, k) {
  if (b.walls.includes(k)) return 'wall';
  if (b.frag[k] & s.broken) return 'broken';
  if (!s.on && b.gate.includes(k)) return 'gate';
  if ((s.beat ? b.low : b.high).includes(k)) return 'tide';
  return '';
}

// A single input may include a free ride. Resolve it atomically so undo, hint and replay agree.
export function move(b, s, k, fly = false) {
  if (!CELLS[k] || complete(b, s)) return { fail: 'finished' };
  if (k === s.at) return { fail: 'same' };
  if (fly && !canFly(b, s)) return { fail: 'used' };
  const blocked = obstacle(b, s, k);
  if (blocked) return { fail: blocked };
  if (!(fly ? FAR : NEAR)[s.at].includes(k)) return { fail: fly ? 'short' : 'far' };
  const to = b.exit[k] || b.wind[k] || k;
  const closed = obstacle(b, s, to);
  if (closed) return { fail: closed };
  if (to === s.at && b.frag[to]) return { fail: 'broken' };
  const n = {
    at: to, next: s.next + (to === b.mail[s.next] ? 1 : 0),
    stamp: s.stamp || to === b.stamp,
    broken: s.broken | (b.frag[s.at] || 0),
    on: b.button.includes(to) ? !s.on : s.on,
    beat: b.high || b.low ? 1 - s.beat : 0,
    jumped: s.jumped || fly,
  };
  return { s: n, k, fly, ride: b.exit[k] ? 'port' : b.wind[k] ? 'wind' : '' };
}

export function legal(b, s, fly = false) {
  return (fly ? FAR : NEAR)[s.at].map(k => move(b, s, k, fly)).filter(m => !m.fail);
}
export function edges(b, s) {
  const list = legal(b, s);
  return canFly(b, s) ? list.concat(legal(b, s, true)) : list;
}

function id(s) {
  return s.at + String(s.broken * 256 + s.next * 16 + s.stamp * 8 + s.on * 4 + s.beat * 2 + s.jumped);
}

// Search the full delivery state, including consumed bridges and the parity of the next beat.
export function solve(b, from = start(b), withStamp = true, budget = 75000) {
  if (complete(b, from)) return !withStamp || from.stamp ? [] : null;
  const root = {s: from, parent: null};
  const queue = [root], visited = new Set([id(from)]);
  for (let i = 0; i < queue.length && i < budget; i++) {
    const node = queue[i];
    for (const m of edges(b, node.s)) {
      const key = id(m.s);
      if (visited.has(key)) continue;
      if (complete(b, m.s)) {
        if (withStamp && !m.s.stamp) continue;
        const path = [m];
        for (let p = node; p.parent; p = p.parent) path.push(p);
        return path.reverse().map(({k, fly}) => ({k, fly}));
      }
      visited.add(key);
      m.parent = node;
      queue.push(m);
    }
  }
  return null;
}
export function replay(b, path) {
  let s = start(b);
  const steps = [];
  for (const {k, fly} of path) {
    const m = move(b, s, k, fly);
    if (m.fail) throw Error('Invalid step ' + k + ' (' + m.fail + ')');
    steps.push(m);
    s = m.s;
  }
  return steps;
}
