// Mulberry32. Isolated generators keep the puzzle of the day independent of visual effects.
export function seeded(seed) {
  let a = seed | 0;
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let x = Math.imul(a ^ a >>> 15, 1 | a);
    x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };
}
export function shuffle(list,rand) {
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
