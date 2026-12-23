import { ROUTES } from '../src/routes.mjs';
import { solve } from '../src/board.mjs';
console.log(JSON.stringify(ROUTES.map(b=>({id:b.id,name:b.name,mail:b.mail,stamp:b.stamp,path:solve(b)}))));
