import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { CITIES } from '../src/routes.mjs';
import { RESIDENTS } from '../src/residents.mjs';
import { icon } from '../src/icons.mjs';
import { postage } from '../src/stamps.mjs';

const root=new URL('../',import.meta.url);
const read=(name,mode='utf8')=>readFile(new URL(name,root),mode);
const moments=[
  ['两份早餐','阿橘抱着一条面包，小邮差在灯塔旁等它。','给你那份刚出炉。另一份别装进邮包，替我放在灯塔的窗台上。','守塔人睡得沉，敲门叫不醒他。可只要闻到黄油味儿，他准会醒。'],
  ['慢车票','开花的站台旁，白桃拿着一张黄车票。','我把车票寄给你了。检票员剪掉的那个角，刚好够一片花瓣从口袋里探出头。','哪一站下车，等睡醒再决定吧。'],
  ['借给风的笔','栗子拿回了铅笔，风车在落日里旋转。','风来还铅笔了。你看，短了这么一大截。','我问它写了什么，它指了指海面。浪一下接一下，把字一直送到你那边。'],
  ['第三盏灯','小狐狸豆灯提着发光的灯笼，身后是一座蘑菇旅店。','今晚我数了两遍，灯的数目总是少一盏。后来小邮差把帽子一摘，我俩都笑了。','它趴在帽檐下面，已经睡得很熟了。'],
  ['杯底的海','青团端着小茶杯，小邮差在拱桥边眨了一下眼。','寄去的杯子收到了吗？底下有一小块蓝，是我烧窑时不小心落进去的海。','喝到最后一口时，轻点儿放。还有一艘小船没靠岸。'],
  ['屋顶鼓手','唱片和落日之间，砰砰给小邮差打拍子。','昨天夜里，雨又来我家屋顶练鼓。我跟了两小节，没跟上。','今天我把空桶摆了一排。下回它来，咱们就能听清每一滴落在哪儿了。'],
  ['多停十秒','夜班列车从身后经过，末班举起了信号牌。','你在空格桥上朝我挥手的时候，整列车都看见了。','今天有个小乘客特意换到靠窗的位子。他有块新手表，想替我数那十秒。'],
  ['认星星','北斗带着一张星图，在雪地观测站旁等小邮差。','我在星图上补了两个小横杠，一个在 F，一个在 J。','合上眼睛试一试。你伸手就能摸到的那两颗，是离家最近的星星。'],
];
const stories=moments.map(([title,alt,a,b],i)=>({
  title,alt,a,b,place:CITIES[i].name,english:CITIES[i].english,
  name:RESIDENTS[i].name,sender:RESIDENTS[i].job,ink:CITIES[i].ink,haze:CITIES[i].paper,
}));
const chips=CITIES.map((c,i)=>'<button data-for="'+i+'" aria-label="读'+RESIDENTS[i].name+'的信" title="'+c.name+' · '+RESIDENTS[i].name+'">'+postage(i)+'</button>').join('');
const [html,css,js,kuai,post,terms,notice]=await Promise.all([
  read('tools/album/page.html'),read('tools/album/page.css'),read('tools/album/page.js'),
  read('node_modules/@fontsource/zcool-kuaile/files/zcool-kuaile-chinese-simplified-400-normal.woff2','base64'),
  read('node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2','base64'),
  read('node_modules/@fontsource/zcool-kuaile/LICENSE'),read('node_modules/@fontsource-variable/nunito/LICENSE'),
]);
const sheet=css.replace('TITLE_WOFF2',kuai).replace('TEXT_WOFF2',post);
const originals=await Promise.all(moments.map((_,i)=>read('docs/八岛壁纸/'+i+'.jpg','base64')));
const merged=html.replaceAll(/@@([a-zA-Z]+)@@/g,(_,id)=>icon(id))
  .replace('<!--PAPERS-->',()=>chips)
  .replace('<!--CSS-->',()=>'<style>'+sheet+'</style>')
  .replace('<!--STORY-->',()=>'<script>const letters='+JSON.stringify(stories)+';\nconst originals='+JSON.stringify(originals)+';\n'+js+'</script>')
  .replace('<!--TYPE-->',()=>'<!--\n'+terms+'\n'+notice+'\n-->');
if(merged.includes('undefined')||merged.includes('@@'))throw Error('An illustration is missing');
const folder=new URL('docs/八岛壁纸/',root);
await mkdir(folder,{recursive:true});
await writeFile(new URL('八岛来信.html',folder),merged);
console.log('Built docs/八岛壁纸/八岛来信.html');
