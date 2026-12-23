import { boardOf } from './board.mjs';

export const CITIES = [
  {
    name: '海盐湾', theme:'bay', english:'Saltwater Bay', case:'80', seal:'灯塔', ferry:'潮汐号',
    clue:'有人捡到了一封没有地址的信。',
    ink:'#1761a5', accent:'#fa503a', paper:'#eefbff', color:'#56c2e1',
    routes:[
      {name:'第一声早安', who:'守塔人', start:'F', mail:'J', stamp:'Y', walls:'12QP0LZ',
        text:'早啊，新来的邮差！\n退潮时我捡到一个信封。它没写地址，只印着八个空圆圈。你带上它吧。'},
      {name:'两份早餐', who:'码头面包师', start:'S', mail:'RUM', stamp:'7', walls:'1Q5T0PVB',
        text:'两份面包都送到了。替我把这张小票夹进信封吧。刚才有个圆圈，沾了面粉就变成了灯塔。'},
      {name:'离港汽笛', who:'摆渡员', start:'P', mail:'6CA', stamp:'K', walls:'2WI4RYHBNL',
        text:'邮戳遇到海水就浮起来了。没错，这是老邮路的信。跳上我的摆渡船，下一站有刚开花的车站。'},
    ],
  },
  {
    name:'桃汽镇', theme:'blossom', english:'Petal Express', case:'80', seal:'花瓣', ferry:'樱色快线',
    clue:'玻璃键只能踩一次，离开就会落下。',
    ink:'#ad3d69',accent:'#fa7069',paper:'#fff5f2',color:'#f3a6b8',
    routes:[
      {name:'玻璃站台', who:'站长', start:'D', mail:'TH', stamp:'4', walls:'1Q2W5YBNU0P',glass:'RFG',
        text:'站台换了新玻璃，一脚下去就能听见钟响。你每走一步，树上的花就落一朵。'},
      {name:'最后一班慢车', who:'打瞌睡的兔子', start:'K', mail:'EM', stamp:'A', walls:'1W457OPBV',glass:'RTGHNY',
        text:'谢谢你叫醒我。睡着的时候，我梦见一辆粉色的小火车，绕着水杯开了整整一圈。'},
      {name:'一去不回的桥', who:'售票员', start:'A', mail:'8Z', stamp:'P', walls:'1RD6J9NV',glass:'5TGFC7UB',
        text:'信封里夹着很久以前的半张票。乘客的名字被折掉了，终点倒是看得清楚。写的是「桌边」。'},
    ],
  },
  {
    name:'落日坡',theme:'sunset',english:'Saffron Hill',case:'60',seal:'风轮',ferry:'柑橘飞梭',
    clue:'顺着箭头落脚，风会再送你一程。',
    ink:'#a84229',accent:'#fb552c',paper:'#fff5df',color:'#ffbb55',
    routes:[
      {name:'顺风件', who:'修风车的人', start:'S', mail:'K', stamp:'U', walls:'12A5TG0PZB',wind:{E:'Y',H:'I'},
        text:'风向我借了支铅笔。它说有一句话，想写在所有路过这里的信上。'},
      {name:'热气球试飞', who:'试飞员', start:'L', mail:'3V', stamp:'0', walls:'12AW4R6GHBC',wind:{I:'T',S:'F',N:'V'},
        text:'我从热气球上看见海里有一条长长的白线。摆渡员说，那是很久没人按过的空格。'},
      {name:'转错的风向', who:'风', start:'X', mail:'9A6', stamp:'M', walls:'124RYGH8OLB',wind:{D:'U',K:'Z',T:'7',N:'3'},
        text:'我写了「慢慢来」。\n可我自己跑得太快，墨还没干，字就吹到信封背面去了。'},
    ],
  },
  {
    name:'萤火林',theme:'firefly',english:'Glowwood',case:'68+',seal:'萤火',ferry:'荧光夜渡',
    clue:'踩下开关键点亮桥，再踩一次会关灯。',
    ink:'#6340ab',accent:'#b6ec4e',paper:'#f4ecff',color:'#9875ed',
    routes:[
      {name:'哪一盏灯', who:'点灯员', start:'D', mail:'J', stamp:'4', walls:'1QZ5TCVY0P',button:'E',gate:'6GB',
        text:'山那边总有盏灯比我亮得晚。我守到很迟才明白，有人在等路过的小家伙安全到家。'},
      {name:'月光邮筒', who:'蘑菇旅店', start:'0', mail:'AD8', stamp:'X', walls:'1W4RTHNB9',button:'M3',gate:'5GF',
        text:'我们把最大的一朵蘑菇让给了月亮。你也来坐一会儿吧，今晚没有人催信。'},
      {name:'林间的回声', who:'一只萤火虫', start:'Q', mail:'7XK', stamp:'P', walls:'2RD65YJNB8',button:'ZS9',gate:'FGT',
        text:'信封上有个指纹。和我住的树年轮一样，一圈又一圈。它的主人一定比灯塔还大。'},
    ],
  },
  {
    name:'青瓷港',theme:'jade',english:'Jade Harbour',case:'68',seal:'拱桥',ferry:'青釉号',
    clue:'进一个漩涡，就会从成对的另一个出来。',
    ink:'#146f74',accent:'#e78232',paper:'#effffb',color:'#51bfa9',
    routes:[
      {name:'隔海相见', who:'陶工', start:'A', mail:'L', stamp:'I', walls:'15TGB6Q0Z',portals:'DK',
        text:'你手里的信我见过。寄信人曾订做一只很大的杯子，说要收集这里的每一场雨。'},
      {name:'两条暗河', who:'潜水员', start:'3', mail:'PAM', stamp:'7', walls:'15TGB6Z9K',portals:'RJX8',
        text:'在水底，往一座岛敲三下，另一座岛就会回你三声。我们管这个叫水下电话。'},
      {name:'向海的门', who:'港口调度员', start:'C', mail:'0QH', stamp:'F', walls:'24TGYB8IM',portals:'WLD7',glass:'SXU',
        text:'水退了，杯底留下一行很小的字。\n「如果有一天我忘了怎么玩，请把这封信还给我。」'},
    ],
  },
  {
    name:'节拍厂',theme:'beat',english:'Tempo Works',case:'65',seal:'唱片',ferry:'黑胶摆渡',
    clue:'两组升降键轮流升起。每跳一步，换一次班。',
    ink:'#a82d40',accent:'#ff4953',paper:'#fff4ed',color:'#ee7070',
    routes:[
      {name:'第一拍', who:'鼓手', start:'D', mail:'K', stamp:'6', walls:'1QZ5TCVY0P',high:'GB',low:'FH',
        text:'敲一下，听见了吗？每一座城的脚步声都不一样。你刚进港，我就知道是你。'},
      {name:'换班铃', who:'调音师', start:'0', mail:'2VM', stamp:'P', walls:'1Q45RNJ',high:'8EGB',low:'I6DC',
        text:'最难调准的是一声轻轻的退格。它的意思，有时候是「让我再试一次」。'},
      {name:'不合拍的齿轮', who:'夜班工人', start:'M', mail:'3LZ', stamp:'9', walls:'14R7YKVC',high:'EDB8',low:'WTFU',wind:{I:'6',J:'S'},
        text:'我替你听了听信封。里面还有一个小小的心跳，跟你敲键的拍子很像。'},
    ],
  },
  {
    name:'夜航城',theme:'metro',english:'Midnight Line',case:'98',seal:'列车',ferry:'子夜列车',
    clue:'空格切换滑翔，整条路只能飞一次，飞到第二圈。',
    ink:'#254fa5',accent:'#f96c69',paper:'#ecf2ff',color:'#759bed',
    routes:[
      {name:'空格起飞', who:'天台信使', start:'F', mail:'K', stamp:'U', walls:'1QZ5TGB0P',spring:true,
        text:'信封边上有一道白印，是空格键的形状。有人把它按下去，才有了我们脚下这片天。'},
      {name:'错层快递', who:'电梯员', start:'2', mail:'6L', stamp:'X', walls:'14RFV8IKM',spring:true,portals:'GP',
        text:'这栋楼没有顶层。再往上就是一张书桌，偶尔能听到有人把耳机放在旁边。'},
      {name:'凌晨的站台', who:'末班车司机', start:'Z', mail:'P2J', stamp:'L', walls:'1WRGYN8K',spring:true,glass:'FDEV',button:'M3',gate:'TB',
        text:'我去过桌边。那里的钟总是走得很快。替我带句话吧，错过末班车也可以等日出。'},
    ],
  },
  {
    name:'银霜屿',theme:'frost',english:'Silver Fjord',case:'63',seal:'星星',ferry:'雪线号',
    clue:'把学过的本领都带上。最后一封信在等你。',
    ink:'#426599',accent:'#e16c47',paper:'#f1faff',color:'#9cbedd',
    routes:[
      {name:'冰上的星图', who:'看星星的人', start:'W', mail:'K7Z', stamp:'L', walls:'14R5TGB8IO',portals:'DJ',button:'X',gate:'6Y',glass:'SM',
        text:'从这里往上看，星星恰好排成字母的样子。我猜有人把我们的地图印在了天上。'},
      {name:'雪落无声', who:'雪地测量员', start:'M', mail:'2P5', stamp:'A', walls:'1WR6YH8K',wind:{V:'E',I:'3'},high:'FGN',low:'4TJ',spring:true,
        text:'第八个圆圈就快填满了。你仔细看，信封上原来一直有地址。只是要从世界外面才能读到。'},
      {name:'寄到桌边', who:'写信的人', start:'Q', mail:'M0F', stamp:'Z', walls:'24R7YHB9K',button:'C',gate:'TG',wind:{O:'6'},glass:'EVJ',portals:'3L',spring:true,
        text:'收信人，键盘前的你。\n以前总怕长大后忘记怎么玩，就给未来寄了封信。谢谢你今天又陪我玩了一会儿。'},
    ],
  },
];

export const ROUTES = CITIES.flatMap((city, c) => city.routes.map((r, i) =>
  boardOf({ ...r, c, i, id: c * 3 + i })));
