import { Game } from './controller.mjs';
import { $ } from './views.mjs';

async function boot() {
  await Promise.allSettled([document.fonts.load('1000 64px Post'),document.fonts.load('48px Kuai')]);
  const game=new Game();
  $('#splash').hidden=true;
  $('#app').classList.replace('loading','ready');
  if (__DEV__) window.post=game;
  const frame=now=>{game.tick(now);requestAnimationFrame(frame);};
  requestAnimationFrame(frame);
}
boot().catch(e=>{
  console.error(e);
  $('#splash strong').textContent='小岛没能加载。请用新版浏览器重新打开完整的游戏文件。';
});
