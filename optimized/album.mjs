// Inline paired, matched shots into an offline comparison sheet.
import {readFile,writeFile} from 'node:fs/promises';
import {CITIES} from '../src/routes.mjs';
import {RESIDENTS} from '../src/residents.mjs';
import {postage,postmark} from '../src/stamps.mjs';
const read=(file,enc='utf8')=>readFile(new URL(file,import.meta.url),enc);
const messages=[
  '面包店已经打烊了。给你留的那一只，还在灯下暖着。',
  '我把靠窗的座位让给了月亮。它一直跟我坐到了终点。',
  '今晚的风很客气。它绕过每盏灯笼，才来敲我的窗。',
  '数到第八盏灯，先别关窗。那是我派去接你的萤火虫。',
  '我做了两只薄瓷杯。一只盛茶，一只扣在烛火上，给你照桥。',
  '屋顶安静下来了。雨刚刚谢过幕，灯还舍不得灭。',
  '今晚过空格桥，我照旧多停了十秒。桥那头也有盏灯在等。',
  '按着 F 和 J 上的小横杠找过来。今晚两颗星星都在家。',
];
const frames=await Promise.all(CITIES.map(async(c,i)=>({
  name:c.name,english:c.english,seal:c.seal,ink:c.ink,ship:c.ferry,
  sender:RESIDENTS[i].name,job:RESIDENTS[i].job,line:messages[i],
  stamp:postage(i),mark:postmark(i,'灯会'),
  day:'data:image/webp;base64,'+await read('frames/pair-'+i+'-day.webp','base64'),
  lamp:'data:image/webp;base64,'+await read('frames/pair-'+i+'-lamp.webp','base64'),
})));
const faces='../node_modules/@fontsource/zcool-kuaile/';
const readFont=await read(faces+'files/zcool-kuaile-chinese-simplified-400-normal.woff2','base64');
const license='<!--\n'+(await read(faces+'LICENSE')).replaceAll('-->','-- >')+'\n-->';
const html=(await read('album-template.html.in'))
 .replace('<!--SCENES-->',()=>JSON.stringify(frames))
 .replace('TITLE_FONT',()=>readFont)
 .replace('<!--LICENSE-->',()=>license);
const album=new URL('../八岛点灯册.html',import.meta.url);
if(process.argv.includes('--check')){
  if(await readFile(album,'utf8')!==html)throw Error('The comparison sheet has changed.');
  console.log('Verified comparison sheet.');
}else await writeFile(album,html);
console.log('Eight pairs. '+(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB offline.');
