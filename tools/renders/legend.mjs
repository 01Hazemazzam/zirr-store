import {chromium} from 'playwright-core';import fs from 'fs';
const u=188,W=14.5*u*2,H=6*u*2,U=u*2; // px, 2x
const F=['إضاءة−','إضاءة+'];const ic={};
const R=[
 [['esc',1.5,'s'],...Array.from({length:12},(_,i)=>['F'+(i+1),1,'f']),['',1,'p']],
 [['`~',1,'d'],...'1! 2@ 3# 4$ 5% 6^ 7& 8* 9( 0) -_ =+'.split(' ').map(x=>[x,1,'d']),['delete',1.5,'e']],
 [['tab',1.5,'s'],...'Qض Wص Eث Rق Tف Yغ Uع Iه Oخ Pح [ج ]د'.split(' ').map(x=>[x,1,'l']),['\\|',1,'d']],
 [['caps lock',1.75,'s'],...'Aش Sس Dي Fب Gل Hا Jت Kن Lم ;ك \'ط'.split(' ').map(x=>[x,1,'l']),['return',1.75,'e']],
 [['shift',2.25,'s'],...'Zئ Xء Cؤ Vر Bلا Nى Mة ,و .ز /ظ'.split(' ').map(x=>[x,1,'l']),['shift',2.25,'e']],
 [['fn',1,'s'],['ctrl',1,'s'],['alt',1,'s'],['super',1.25,'s'],['',5,''],['super',1.25,'e'],['alt',1,'e'],['◀',1,'a'],['▲▼',1,'v'],['▶',1,'a']]];
fs.writeFileSync('../bl/keys.json',JSON.stringify(R.map(r=>r.map(k=>[k[1],k[2]]))));
let h='';R.forEach((r,i)=>{let x=0;for(const [t,w,c] of r){const L=x*U,T=i*U,WW=w*U;const box=(st,txt,sz,fw=400)=>`<div style="position:absolute;${st};font-size:${sz}px;font-weight:${fw};line-height:1;white-space:nowrap">${txt}</div>`;
 let inner='';if(c=='l'){const a=t[0],b=t.slice(1);inner=box('left:78px;top:76px',a,104)+box('right:78px;bottom:82px;direction:rtl',b,112,400)}
 if(c=='d'){inner=box('left:0;right:0;text-align:center;top:84px',t[1].replace('&','&amp;'),82)+box('left:0;right:0;text-align:center;bottom:80px',t[0].replace('`','`'),92)}
 if(c=='s')inner=box('left:66px;bottom:74px',t,64);if(c=='e')inner=box('right:66px;bottom:74px',t,64);if(c=='f')inner=box('left:0;right:0;text-align:center;top:154px',t,68);if(c=='a')inner=box('left:0;right:0;text-align:center;top:160px',t,52);
 if(c=='v')inner=box('left:0;right:0;text-align:center;top:92px','▲',48)+box('left:0;right:0;text-align:center;bottom:92px','▼',48);
 if(c=='p')inner=`<div style="position:absolute;left:${U/2-62}px;top:${U/2-62}px;width:124px;height:124px;border-radius:50%;border:7px solid #888"></div>`;
 h+=`<div style="position:absolute;left:${L}px;top:${T}px;width:${WW}px;height:${U}px">${inner}</div>`;x+=w}});
const f=n=>`data:font/woff2;base64,${fs.readFileSync('D:/AI-WORK/OPUS-5.6/zirr-store/prototype/fonts/'+n,'base64')}`;
const b=await chromium.launch({channel:'chrome'});const p=await b.newPage({viewport:{width:W,height:H}});
await p.setContent(`<style>@font-face{font-family:G;src:url(${f('alexandria-latin-wght-normal.woff2')});font-weight:100 900}@font-face{font-family:G;src:url(${f('ibm-plex-sans-arabic-arabic-400-normal.woff2')});unicode-range:U+0600-06FF}body{margin:0;background:#000;color:#fff;font-family:G,Segoe UI Symbol}</style>${h}`);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);await p.screenshot({path:'../bl/legend.png'});await b.close();
