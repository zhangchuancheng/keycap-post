export function readMoves(path) {
  if (typeof path !== 'string' || path.length>4000 || !/^(?:\^?[A-Z0-9])*$/.test(path)) throw Error('无效的邮路记录');
  return (path.match(/\^?[A-Z0-9]/g)||[]).map(x=>({k:x.at(-1),fly:x.length===2}));
}
export function writeMoves(history) {
  return history.map(m=>(m.fly?'^':'')+m.k).join('');
}
