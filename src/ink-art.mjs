import { TAU } from './kit.mjs';

export const night='#153858', navy='#193054', red='#f14933', white='#fffce9', gold='#ffc54c';
export class Brush {
  constructor(ctx){
    this.c=ctx;
    this.paths=new Map();
  }
  push(x,y,size=1,angle=0,sy=size){
    const c=this.c;c.save();c.translate(x,y);if(angle)c.rotate(angle);c.scale(size,sy);
    return this;
  }
  pop(){this.c.restore();}
  paint(fill,color,width){
    const c=this.c;
    if(fill){c.fillStyle=fill;c.fill();}
    if(color){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
  }
  fade(top,bottom,y0,y1){
    const grad=this.c.createLinearGradient(0,y0,0,y1);
    grad.addColorStop(0,top);grad.addColorStop(1,bottom);
    return grad;
  }
  box(x,y,w,h,r,fill,edge,width=.026){
    const c=this.c;
    c.beginPath();c.roundRect(x-w*.5,y-h*.5,w,h,r);
    this.paint(fill,edge,width);
  }
  oval(x,y,rx,ry,fill,edge,width=.025,a=0){
    const c=this.c;
    c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);
    this.paint(fill,edge,width);
  }
  poly(fill,edge,width,...points){
    const c=this.c;c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    if(fill)c.closePath();
    this.paint(fill,edge,width);
  }
  line(edge,width,...points){this.poly(null,edge,width,...points);}
  path(d,fill,edge,width=.025){
    if(!this.paths.has(d))this.paths.set(d,new Path2D(d));
    const path=this.paths.get(d),c=this.c;
    if(fill){c.fillStyle=fill;c.fill(path);}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(path);}
  }
  label(value,x,y,size,ink=night,font='Post,sans-serif',weight=1000){
    const c=this.c;
    this.push(x,y,size*.01);
    c.font=weight+' 100px '+font;
    c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
    c.fillText(value,0,3);this.pop();
  }
  envelope(x,y,s=1,tint=red){
    this.push(x,y,s);
    this.box(0,0,.74,.492,.074,white,tint,.051);
    this.path('M-.335-.181L0 .066 .335-.181',null,tint,.048);
    this.oval(0,.044,.069,.069,tint);
    this.pop();
  }
  bird(x,y,size,t,air=0,wave=0,still=false,lean=0,wink=false){
    const sway=still?0:Math.sin(t*3.17),lift=.014*sway;
    const flap=still?0:Math.cos(t*22)*.361;
    const blink=!still&&(t+.44)%4.53<.104;
    this.push(x,y-lift,size,lean);
    for(const side of [-1,1]){
      this.push(side*.113,-.021,.99,side*air*.338);
      this.oval(0,.004,.102,.068,'#efa030','#a05c32',.018);
      this.oval(-.016,-.016,.073,.031,gold);
      this.pop();
    }
    this.push(-.224,-.358,1,.109+sway*.08);
    this.path('M-.057 0Q-.14 .052-.313 .02L-.44 .014L-.391 .097L-.48 .16Q-.267 .248-.071 .137Z',red,'#ae332c',.018);
    this.line(white,.024,-.281,.054,-.303,.161);this.pop();
    this.oval(0,-.292,.298,.279,'#c7e0eb',navy,.023);
    this.oval(.024,-.324,.265,.262,'#fcfbef');
    for(const sign of [-1,1]){
      const raised=air*(1.21+flap)+(sign===-1?wave*(1.77+.24*sway):.15);
      this.push(sign*.243,-.362,1,-sign*(.654+raised));
      this.oval(0,.106,.09,.184,'#c2deed',navy,.018);
      this.oval(-.012,.076,.079,.152,'#f1f6ee');
      this.pop();
    }
    this.line('#975336',.052,-.231,-.382,-.116,-.296,.014,-.246,.194,-.174);
    this.push(.161,-.176,1,-.083);
    this.box(0,0,.255,.187,.046,'#c46a1b','#813c20',.022);
    this.box(0,-.04,.255,.102,.04,'#ffbd52','#a65326',.018);
    this.box(0,.022,.062,.078,.017,'#8d4730');this.oval(0,.026,.02,.02,gold);
    this.pop();
    this.oval(0,-.413,.332,.111,'#b12b22','#a83221',.019);
    this.oval(.005,-.451,.351,.113,red);
    this.oval(-.221,-.415,.066,.078,'#f15231');
    this.push(.005,-.642,1,sway*.054-.042);
    this.oval(0,.018,.333,.285,'#bad4e6',navy,.019);
    this.oval(.014,-.004,.321,.268,this.fade(white,'#e9eee1',-.104,.269));
    for(const s of [-1,1]){
      this.oval(.018+s*.209,.087,.051,.026,'#ffaa91');
      if(blink||(s===-1&&wink))this.line(navy,.018,s*.141-.013,.016,s*.141+.042,.016);
      else {
        this.oval(.016+s*.141,.017,.031,.061,navy);
        this.oval(.022+s*.141,-.014,.009,.016,white);
      }
    }
    this.oval(.026,.098,.102,.066,'#d66c1c','#99501b',.011);
    this.oval(.026,.078,.115,.052,'#ffb022');
    this.oval(.01,.059,.061,.018,'#ffdc6a');
    this.push(-.014,-.224,1,-.052);
    this.oval(0,-.065,.38,.145,'#144c92',navy,.022);
    this.oval(0,-.092,.338,.105,this.fade('#3881d9','#154aa8',-.193,.024));
    this.box(0,-.004,.617,.094,.047,'#162e57');
    this.box(0,.014,.616,.026,.013,gold);
    this.oval(.029,.066,.327,.065,'#10294e');
    this.oval(.033,.046,.31,.046,'#2461ad');
    for(const s of [-1,1])for(let j=0;j<2;j++)this.line(gold,.017,s*.062,j*.034-.006,s*(.165-.024*j),j*.034-.032);
    this.oval(.012,0,.081,.083,gold,'#a56928',.012);
    this.envelope(.012,0,.135,'#a16726');
    this.pop();this.pop();this.pop();
  }
  mailbox(x,y,s=1){
    this.push(x,y,s);
    this.oval(0,.037,.199,.065,'#152d474d');
    this.box(0,-.065,.19,.18,.018,navy);
    this.box(0,-.307,.36,.451,.081,'#b02e22',navy,.026);
    this.box(-.023,-.318,.282,.395,.062,red);
    this.box(0,-.506,.429,.131,.064,'#d43727','#a1261c',.022);
    this.box(-.014,-.53,.369,.08,.04,'#ff593c');
    this.box(-.019,-.402,.238,.06,.021,'#591f26');
    this.envelope(-.018,-.256,.239);
    this.box(0,.005,.404,.076,.025,navy);
    this.pop();
  }
  stamp(x,y,s,t) {
    this.push(x,y,s,.123*Math.sin(t*2.6)-.133);
    this.box(0,.027,.576,.662,.054,'#86451d');
    this.box(0,0,.553,.644,.036,gold,white,.032);
    this.box(0,0,.423,.513,.037,'#ed8a21',white,.012);
    for(const m of [-1,1])for(let i=-2;i<=2;i++){
      this.oval(m*.273,.122*i,.022,.024,white);
      this.oval(.1*i,m*.321,.021,.023,white);
    }
    this.path('M0-.196 .055-.062 .193-.055 .087 .034 .124 .177 0 .096-.122 .177-.088 .034-.193-.055-.058-.062Z',white);
    this.pop();
  }
  pine(x,y,s,p,ice=false){
    this.push(x,y,s);
    this.oval(0,.038,.36,.116,'#13253642');
    this.box(0,-.174,.114,.372,.025,'#864635');
    for(let j=0;j<3;j++){
      const w=.377-j*.066,z=-.21-j*.174;
      this.poly(j?(ice?'#f5fcff':p.leaf):p.tree,p.tree,.023,-w,z,.009,z-.51,w,z,.12,z+.066,-.17,z+.04);
      this.poly('#1745632e',null,0,.01,z-.51,w,z,.12,z+.066);
    }
    this.pop();
  }
  cottage(x,y,s,p,office=false){
    this.push(x,y,s);
    this.oval(0,0,.533,.159,'#13344350');
    this.box(0,-.271,.868,.555,.067,p.face,p.dark,.034);
    this.box(.344,-.28,.173,.45,.036,'#18476530');
    this.box(.193,-.851,.128,.339,.021,p.face,p.dark,.031);
    this.poly(p.roof,p.dark,.031,-.516,-.483,-.306,-.897,.272,-.897,.513,-.483);
    this.path('M-.486-.512H.49',null,'#842a2b',.072);
    this.line('#ffeab474',.041,-.274,-.844,.24,-.844);
    this.box(.099,-.177,.21,.356,.03,p.dark);
    this.box(-.211,-.259,.211,.19,.023,p.night?'#ffee82':'#71cce2',p.dark,.027);
    this.line(p.dark,.018,-.211,-.176,-.211,-.346);
    this.oval(.158,-.154,.017,.017,gold);
    if(office){
      for(let i=0;i<9;i++)this.box(-.422+.106*i,-.407,.114,.174,.021,i%2?white:p.accent);
      this.oval(0,-.711,.19,.181,p.dark,white,.027);this.envelope(0,-.709,.334);
    }
    this.pop();
  }
  mouse(x,y,s,angle,fleet,t,speed=0){
    this.push(x,y,s,angle);
    const f=fleet,lean=f.s===3?.045:0;
    for(const side of [-1,1]){
      const a=.376+Math.sin(t*6+side)*.12;
      this.line('#f9fff594',.046,side*.545,a,side*.764,a+.46+speed*.31,side*1.078,a+1.16+speed*.66);
    }
    this.oval(0,.031,.63,1.053,'#0d2a4e70');
    this.box(0,.065,1.099,1.939,.49,f.hull,navy,.037);
    this.box(-.006,.004,1.11,1.899,.487,f.line,f.hull,.038);
    this.push(lean,-.054,.955);
    this.box(0,0,1.064,1.814,.493,f.body);
    this.path('M-.444-.521Q-.319-.885-.09-.854',null,'#ffffffa6',.046);
    this.path('M-.434 .513Q0 .916 .435 .495',null,'#1435543d',.08);
    this.line(f.hull,.035,0,-.916,0,-.192);
    this.box(0,-.415,.222,.45,.113,f.hull);
    this.box(0,-.436,.126,.358,.062,navy);
    for(let i=0;i<5;i++)this.box(0,-.571+i*.062,.119,.027,.008,f.line);
    this.envelope(0,.52,.536,f.hull);
    this.pop();
    for(const m of [-1,1]){
      this.oval(m*.539,.366,.149,.146,red,night,.021);
      this.oval(m*.539,.366,.071,.07,f.hull);
      this.line(white,.049,m*.539,.235,m*.539,.283);
      this.line(white,.049,m*.539,.449,m*.539,.496);
    }
    this.pop();
  }
}
