import { start, solve } from '../src/board.mjs';
import { ROUTES } from '../src/routes.mjs';
const path = solution => solution?.map(m => (m.fly ? '^' : '') + m.k).join('') ?? '--';
for (const b of ROUTES) {
  const direct = solve(b, start(b), false), stamp = solve(b);
  console.log(b.id+1, direct?.length, stamp?.length, path(direct), path(stamp), b.name);
}
