const $=id=>document.getElementById(id),cv=$('cv'),g2=cv.getContext('2d'),ov=View3D.ov.getContext('2d');
let g=g2;
const W=1000,H=500,M=45,R=12;
const POCKETS=[[0,0],[500,-6],[1000,0],[0,500],[500,506],[1000,500]];
const COL=['#f4efe2','#e9b915','#1d4fb8','#c92a22','#5b2a86','#e26a14','#14744a','#7d1f24','#151515'];
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let hist=load('hist',[]),peer,conn,room=false,me=0,st,moving=false,pending=null,shot=null,aim=0,drag=null,portrait=false;
$('name').value=load('name','');
const myName=()=>$('name').value.trim()||'Jogador';
$('name').onchange=()=>save('name',myName());

const embaralhar=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function newState(turn=0,names=[myName(),'Adversário'],solo=false){
 // armação oficial: 8 no centro, uma lisa e uma listrada nos cantos de trás, o resto sorteado
 const li=embaralhar([1,2,3,4,5,6,7]),ls=embaralhar([9,10,11,12,13,14,15]),ordem=Array(15).fill(0);
 ordem[4]=8;[ordem[10],ordem[14]]=embaralhar([li.pop(),ls.pop()]);
 const resto=embaralhar([...li,...ls]);
 for(let i=0;i<15;i++)if(!ordem[i])ordem[i]=resto.pop();
 const folga=()=>Math.random()-.5; // nenhuma armação é perfeita: cada bola fica até 0,5 px fora do lugar
 const balls=[{n:0,x:250,y:250}];let k=0;
 for(let c=0;c<5;c++)for(let r=0;r<=c;r++)balls.push({n:ordem[k++],x:720+c*R*1.75+folga(),y:250+(r-c/2)*R*2.02+folga()});
 balls.forEach(b=>Object.assign(b,{vx:0,vy:0,in:false}));
 return{id:Date.now()+'-'+Math.random().toString(36).slice(2,7),balls,turn,names,group:[null,null],hand:false,brk:true,winner:null,msg:solo?'Encaçape todas as bolas':'Saída',solo,tacadas:0,t0:Date.now(),t1:0};
}
function resolverSolo(){
 const c=st.balls[0],resto=st.balls.filter(b=>b.n&&!b.in).length,falta=c.in;
 st.tacadas++;
 if(falta)Object.assign(c,{in:false,x:250,y:250});
 st.hand=falta&&resto>0;
 if(!resto){
  st.winner=0;st.t1=Date.now();st.t=Math.round((st.t1-st.t0)/1000);
  const r=load('solo',null);
  st.novo=!r||st.tacadas<r.tacadas||(st.tacadas===r.tacadas&&st.t<r.tempo);
  if(st.novo)save('solo',{tacadas:st.tacadas,tempo:st.t});
 }
 st.msg=resto?(falta?'Branca na caçapa. Bola na mão':resto+(resto>1?' bolas restantes':' bola restante')):'Mesa limpa!';
}
function fim(){
 const s=st.solo,eu=conn?st.winner===me:null;
 $('fim').className=s||eu===null?'':eu?'v':'d';
 set('fimT',s?'Mesa limpa!':eu===null?st.names[st.winner]+' venceu!':eu?'Vitória!':'Derrota');
 set('fimP',s?`${st.tacadas} ${st.tacadas===1?'tacada':'tacadas'} · ${fmt(st.t)}${st.novo?' · Novo recorde!':''}`:st.msg);
}
const type=n=>n<8?'lisas':'listradas';
const left=t=>st.balls.filter(b=>b.n&&b.n!==8&&!b.in&&type(b.n)===t).length;
const myTurn=()=>!moving&&st.winner===null&&(conn?st.turn===me:!room);

function fire(s){
 Som.tocar('tacada',.7);aim=Math.atan2(s.vy,s.vx);
 const c=st.balls[0];c.x=s.x;c.y=s.y;c.vx=s.vx;c.vy=s.vy;c.in=false;
 shot={first:null,potted:[],spin:s.spin,dx:s.vx,dy:s.vy,local:s.local};
 moving=true;st.hand=false;
}
function step(){
 const B=st.balls.filter(b=>!b.in);
 for(const b of B){
  b.x+=b.vx;b.y+=b.vy;
  const v=Math.sqrt(b.vx*b.vx+b.vy*b.vy),nv=Math.max(0,v*.9975-.0008),f=v?nv/v:0;
  b.vx*=f;b.vy*=f;
  if(POCKETS.some(p=>(b.x-p[0])**2+(b.y-p[1])**2<26*26)){b.in=true;b.vx=b.vy=0;shot.potted.push(b.n);Som.tocar('cacapa',.9);fx.push({x:b.x,y:b.y,t:performance.now()});continue}
  if(b.x<R||b.x>W-R){b.x=b.x<R?R:W-R;b.vx*=-.85;Som.tocar('tabela',Math.abs(b.vx)/5)}
  if(b.y<R||b.y>H-R){b.y=b.y<R?R:H-R;b.vy*=-.85;Som.tocar('tabela',Math.abs(b.vy)/5)}
 }
 // colisões: iteração tipo Gauss-Seidel. Os pares que se tocam são ordenados do mais encavalado
 // ao menos e resolvidos 3 vezes por passo, para a energia se propagar pela armação
 const par=[];
 for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){
  const a=B[i],b=B[j];if(a.in||b.in)continue;
  const f=4*R*R-((b.x-a.x)**2+(b.y-a.y)**2);
  if(f>0)par.push([f,a,b]);
 }
 if(par.length){par.sort((u,v)=>v[0]-u[0]);for(let k=0;k<3;k++)for(const [,a,b] of par)choque(a,b)}
}
function choque(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.sqrt(dx*dx+dy*dy);
 if(!d||d>=2*R)return;
 const nx=dx/d,ny=dy/d,o=(2*R-d)/2;
 a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;
 const p=((a.vx-b.vx)*nx+(a.vy-b.vy)*ny)*.97;
 if(p<=0)return;
 a.vx-=p*nx;a.vy-=p*ny;b.vx+=p*nx;b.vy+=p*ny;
 Som.tocar('bola',p/4);
 if(a.n===0&&shot.first===null){shot.first=b.n;a.vx+=shot.dx*shot.spin*.35;a.vy+=shot.dy*shot.spin*.35}
}
function resolve(){
 if(st.solo)return resolverSolo();
 const me_=st.turn,op=1-me_,{first,potted}=shot,c=st.balls[0];
 const g0=st.group[me_],before=g0?left(g0)+potted.filter(n=>n&&n!==8&&type(n)===g0).length:7;
 let foul=c.in?'branca na caçapa':first===null?'não tocou em nenhuma bola':
  g0&&((before>0&&(first===8||type(first)!==g0))||(!before&&first!==8))?'tocou na bola errada':
  !g0&&!st.brk&&first===8?'tocou primeiro na 8':null;
 if(potted.includes(8)){
  if(st.brk){const b=st.balls.find(b=>b.n===8);Object.assign(b,{in:false,x:750,y:250});while(st.balls.some(o=>o!==b&&!o.in&&Math.hypot(o.x-b.x,o.y-b.y)<2*R))b.x-=R}
  else{st.winner=g0&&!before&&!foul?me_:op;st.msg=st.names[st.winner]+' venceu! '+(st.winner===me_?'Encaçapou a 8.':st.names[me_]+' encaçapou a 8 fora de hora.');record();return}
 }
 const obj=potted.filter(n=>n&&n!==8);
 if(!st.group[me_]&&!st.brk&&!foul&&obj.length){st.group[me_]=type(obj[0]);st.group[op]=obj[0]<8?'listradas':'lisas'}
 const keep=!foul&&obj.some(n=>!st.group[me_]||type(n)===st.group[me_]);
 st.brk=false;
 if(!keep)st.turn=op;
 st.hand=!!foul;
 if(c.in)Object.assign(c,{in:false,x:250,y:250});
 st.msg=foul?'Falta: '+foul+'. Bola na mão':keep?'Continua jogando':'Passou a vez';
}
function record(){
 if(hist.some(h=>h.id===st.id))return;
 hist.push({id:st.id,a:st.names[st.winner],b:st.names[1-st.winner],d:Date.now()});save('hist',hist);
}
function merge(list){
 if(!Array.isArray(list))return;
 for(const h of list)if(h&&h.id&&!hist.some(x=>x.id===h.id))hist.push({id:String(h.id),a:String(h.a),b:String(h.b),d:+h.d});
 save('hist',hist);
}
const send=o=>conn&&conn.open&&conn.send(o);

function wire(c){
 c.on('open',()=>{conn=c;send({t:'hello',name:myName(),hist,state:me===0?st:null})});
 c.on('data',m=>{
  if(m.t==='hello'){
   merge(m.hist);
   if(me===0){st.names=[myName(),String(m.name).slice(0,14)];send({t:'sync',state:st});show(true)}
   else if(m.state){st=m.state;moving=false;send({t:'hello',name:myName(),hist});show(true)}
  }else if(m.t==='shot'){fire({...m.s,local:false})}
  else if(m.t==='sync'){pending=m.state}
 });
 c.on('close',()=>{conn=null;st.msg='Adversário desconectou';status(st.msg)});
}
// TURN (opcional), para redes que bloqueiam a conexão direta entre os aparelhos.
const TURN=[]; // ex.: {urls:'turn:servidor:3478',username:'usuario',credential:'senha'}
const opcoes=()=>TURN.length?{config:{...peerjs.util.defaultConfig,iceServers:[...peerjs.util.defaultConfig.iceServers,...TURN]}}:undefined;
function open(id,ready){
 peer?.destroy();conn=null;room=true;$('share').hidden=true;
 peer=new Peer(id||undefined,opcoes());
 const me_peer=peer;
 peer.once('open',ready);
 peer.on('disconnected',()=>setTimeout(()=>{if(!me_peer.destroyed&&me_peer.disconnected)me_peer.reconnect()},3000));
 peer.on('error',e=>{st.msg='Erro de conexão: '+e.type;status(st.msg)});
}
const PRE='sinuca-clube-';
$('create').onclick=()=>{
 const code=[...crypto.getRandomValues(new Uint8Array(10))].map(n=>'abcdefghjkmnpqrstuvwxyz23456789'[n%31]).join('');
 me=0;st=newState();moving=false;pending=null;$('code').value=code;
 open(PRE+code,()=>{
  const link=location.href.split('#')[0]+'#'+code;
  invite=link;$('share').hidden=false;
  status('Aguardando adversário. Envie o código '+code);
 });
 peer.on('connection',c=>{if(conn&&conn.open)c.on('open',()=>c.close());else{status('Convidado encontrado, conectando…');wire(c)}});
};
$('join').onclick=()=>{
 const code=$('code').value.trim().toLowerCase();if(!code)return;
 me=1;status('Conectando…');
 open(null,()=>wire(peer.connect(PRE+code,{reliable:true})));
 const tentativa=peer;
 setTimeout(()=>{if(peer===tentativa&&!conn)status('Não conectou. Quem criou a sala precisa estar com o jogo aberto na tela. Se estiver, a rede pode estar bloqueando a conexão. Toque em Entrar para tentar de novo.')},15000);
};
$('again').onclick=()=>{
 if(st.winner===null||(room&&!conn))return;
 st=newState(st.solo?0:1-st.winner,st.names,st.solo);send({t:'sync',state:st});
};
function leave(){
 peer?.destroy();peer=null;conn=null;$('share').hidden=true;room=false;me=0;moving=false;pending=null;st=newState();
}
$('local').onclick=()=>$('modo').showModal();
$('dois').onclick=()=>{$('modo').close();leave();status('');show(true)};
$('solo').onclick=()=>{$('modo').close();leave();st=newState(0,[myName(),''],true);status('');show(true)};
$('fimMenu').onclick=()=>$('back').click();
$('back').onclick=()=>{
 if(st.winner===null&&!confirm('Sair da partida?'))return;
 leave();status('');show(false);
};
$('rank').onclick=()=>{
 const s={};
 for(const h of hist){(s[h.a]??=[0,0])[0]++;(s[h.b]??=[0,0])[1]++}
 $('table').textContent='';
 const rows=Object.entries(s).sort((a,b)=>b[1][0]-a[1][0]);
 for(const [n,[v,d]] of rows){const p=document.createElement('p');p.textContent=`${n}: ${v} vitórias, ${d} derrotas`;$('table').append(p)}
 if(!rows.length)$('table').textContent='Nenhuma partida terminada ainda.';
 const sr=load('solo',null);
 if(sr){const p=document.createElement('p');p.textContent=`1 jogador, mesa limpa: ${sr.tacadas} tacadas em ${fmt(sr.tempo)}`;$('table').append(p)}
 $('dlg').showModal();
};

$('power').onchange=e=>{
 const p=e.target.value/100;e.target.value=0;
 if(p<.03||!myTurn())return;
 const c=st.balls[0],v=p*5.5;
 const s={x:c.x,y:c.y,vx:Math.cos(aim)*v,vy:Math.sin(aim)*v,spin};
 send({t:'shot',s});fire({...s,local:true});setSpin(0);
};
$('left').onclick=()=>aim-=.0028;
$('right').onclick=()=>aim+=.0028;
addEventListener('keydown',e=>{if(e.target.tagName!=='INPUT'){if(e.key==='ArrowLeft')aim-=.0028;if(e.key==='ArrowRight')aim+=.0028}});

let lastA=0,spin=0;
function setSpin(v){
 spin=Math.max(-1,Math.min(1,Math.round(v*10)/10));
 $('spin').style.setProperty('--y',-spin);$('spin').setAttribute('aria-valuenow',spin);
 $('spinTxt').textContent=spin?`${spin>0?'Seguida':'Puxada'} ${Math.round(Math.abs(spin)*100)}%`:'Centro';
}
const dot=e=>{if(e.type==='pointermove'&&!e.buttons)return;const r=$('spin').getBoundingClientRect();setSpin((.5-(e.clientY-r.top)/r.height)*2.6)};
$('spin').onpointerdown=e=>{$('spin').setPointerCapture(e.pointerId);dot(e)};
$('spin').onpointermove=dot;
$('spin').onkeydown=e=>{if(e.key==='ArrowUp')setSpin(spin+.1);if(e.key==='ArrowDown')setSpin(spin-.1)};
function point(e){
 if(View3D.ativa)return View3D.ponto(e);
 const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*cv.width/r.width,y=(e.clientY-r.top)*cv.height/r.height;
 return portrait?[y-M,590-x-M]:[x-M,y-M];
}
function move(e){
 if(!drag||!myTurn())return;
 const [x,y]=point(e),c=st.balls[0];
 if(drag==='ball'){
  const nx=Math.min(W-R,Math.max(R,x)),ny=Math.min(H-R,Math.max(R,y));
  if(!st.balls.some(b=>b.n&&!b.in&&Math.hypot(b.x-nx,b.y-ny)<2*R)){c.x=nx;c.y=ny}
 }else{const a=Math.atan2(y-c.y,x-c.x);aim+=Math.atan2(Math.sin(a-lastA),Math.cos(a-lastA))*.7;lastA=a}
}
cv.onpointerdown=e=>{
 const [x,y]=point(e),c=st.balls[0];
 drag=st.hand&&Math.hypot(x-c.x,y-c.y)<R*3?'ball':'aim';
 e.target.setPointerCapture(e.pointerId);lastA=Math.atan2(y-c.y,x-c.x);move(e);
};
cv.onpointermove=move;
cv.onpointerup=cv.onpointercancel=()=>drag=null;
function vista(on){const ok=View3D.ligar(on,bg);cv.hidden=ok;$('view').textContent=ok?'2D':'3D';save('v3d',ok)}
$('view').onclick=()=>vista(!View3D.ativa);

// mesa desenhada uma única vez
const bg=document.createElement('canvas');bg.width=W+2*M;bg.height=H+2*M;
{const x=bg.getContext('2d');
 const P=(pts,c)=>{x.beginPath();pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=c;x.fill()};
 const w=x.createLinearGradient(0,0,0,bg.height);w.addColorStop(0,'#8a4a2c');w.addColorStop(.5,'#66321f');w.addColorStop(1,'#82442a');
 x.beginPath();x.roundRect(0,0,bg.width,bg.height,22);x.fillStyle=w;x.fill();
 x.strokeStyle='#ffffff35';x.lineWidth=2;x.stroke();
 const f=x.createRadialGradient(545,250,40,545,295,640);f.addColorStop(0,'#4aa36f');f.addColorStop(.45,'#248b53');f.addColorStop(1,'#145a36');
 x.fillStyle=f;x.fillRect(30,30,W+30,H+30);
 for(let i=0;i<9000;i++){x.fillStyle=i%2?'#ffffff0a':'#00000014';x.fillRect(M+Math.random()*W,M+Math.random()*H,2,2)}
 
 x.lineWidth=1;x.strokeStyle='#8fe0b055';
 const L=[[59,0],[523,0],[519,15],[75,15]],S=[[59,0],[531,0],[515,15],[75,15]];
 for(const i of [0,1]){
  for(const j of [0,1]){P(L.map(([u,v])=>[i?bg.width-u:u,j?bg.height-30-v:30+v]),'#1a6c40');x.stroke()}
  P(S.map(([u,v])=>[i?bg.width-30-v:30+v,u]),'#1a6c40');x.stroke();
 }
 for(const [px,py] of POCKETS){x.beginPath();x.arc(M+px,M+py,25,0,7);x.fillStyle='#050505';x.fill();x.lineWidth=7;x.strokeStyle='#2b170e';x.stroke()}
 const d=(a,b)=>P([[a-4,b],[a,b-6],[a+4,b],[a,b+6]],'#f4f1ea');
 for(const i of [125,250,375,625,750,875]){d(M+i,15);d(M+i,bg.height-15)}
 for(const i of [125,250,375]){d(15,M+i);d(bg.width-15,M+i)}
}
const fx=[];
function efeitos(){
 const now=performance.now();
 while(fx.length&&now-fx[0].t>700)fx.shift();
 for(const f of fx){
  const k=(now-f.t)/700;
  g.save();g.globalAlpha=Math.max(0,1-k);g.shadowColor='#ffe27a';g.shadowBlur=18;g.strokeStyle='#fff3c4';g.lineWidth=3;
  g.beginPath();g.arc(f.x,f.y,Math.max(1,14+40*k),0,7);g.stroke();
  for(let i=0;i<10;i++){const a=i*.628+k,r=10+(i%2?70:45)*k;circle(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r,Math.max(0,3.5*(1-k)),'#fff3c4')}
  g.restore();
 }
}
const circle=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=c;g.fill()};
function ball(b){
 const {x,y,n}=b;
 circle(x+3,y+4,R,'#0006');circle(x,y,R,n>8?COL[0]:COL[n>8?n-8:n]);
 if(n>8){g.save();g.beginPath();g.arc(x,y,R,0,7);g.clip();g.fillStyle=COL[n-8];g.fillRect(x-R,y-7,2*R,14);g.restore()}
 if(n){circle(x,y,5.5,'#fff');g.fillStyle='#000';g.font='bold 8px Montserrat,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n,x,y+.5)}
 const s=g.createRadialGradient(x-4,y-5,1,x,y,R);s.addColorStop(0,'#fff9');s.addColorStop(.35,'#fff0');s.addColorStop(1,'#0007');circle(x,y,R,s);
}
function guide(){
 const c=st.balls[0],dx=Math.cos(aim),dy=Math.sin(aim);
 let t=1500,hit=null;
 if(dx)t=Math.min(t,((dx>0?W-R:R)-c.x)/dx);
 if(dy)t=Math.min(t,((dy>0?H-R:R)-c.y)/dy);
 for(const b of st.balls){
  if(!b.n||b.in)continue;
  const ax=b.x-c.x,ay=b.y-c.y,p=ax*dx+ay*dy,q=4*R*R-(ax*ax+ay*ay-p*p);
  if(p>0&&q>0&&p-Math.sqrt(q)<t){t=p-Math.sqrt(q);hit=b}
 }
 const ex=c.x+dx*t,ey=c.y+dy*t;
 g.strokeStyle='#fffc';g.lineWidth=1.5;g.beginPath();g.moveTo(c.x,c.y);g.lineTo(ex,ey);g.stroke();
 g.beginPath();g.arc(ex,ey,R,0,7);g.stroke();
 if(hit){g.beginPath();g.moveTo(hit.x,hit.y);g.lineTo(hit.x+(hit.x-ex)*2.5,hit.y+(hit.y-ey)*2.5);g.stroke()}
 const p=+$('power').value,back=R+6+p*.9;
 const seg=(a,b,w,cor)=>{g.strokeStyle=cor;g.lineWidth=w;g.beginPath();g.moveTo(c.x+dx*a,c.y+dy*a);g.lineTo(c.x+dx*b,c.y+dy*b);g.stroke()};
 g.save();g.lineCap='round';g.shadowColor='#000c';g.shadowBlur=8;g.shadowOffsetY=6;
 seg(-back-130,-back-300,9,'#5a321c');seg(-back,-back-130,6,'#ead6a8');seg(-back,-back-5,6,'#3a7bd5');
 if(p){
  const n=24+p*1.8,cor=`hsl(${120-p*1.2},90%,55%)`;
  seg(R+4,n,5,cor);
  g.beginPath();g.moveTo(c.x+dx*(n+16),c.y+dy*(n+16));g.lineTo(c.x+dx*n-dy*10,c.y+dy*n+dx*10);g.lineTo(c.x+dx*n+dy*10,c.y+dy*n-dx*10);g.fillStyle=cor;g.fill();
 }
 g.restore();
}
function draw(){
 const p=innerHeight>innerWidth;
 if(p!==portrait||cv.width!==(p?590:1090)){portrait=p;cv.width=p?590:1090;cv.height=p?1090:590}
 if(View3D.ativa){
  g=ov;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,bg.width,bg.height);g.translate(M,M);
  efeitos();if(myTurn())guide();View3D.desenhar(st.balls);g=g2;
 }else{
 g.setTransform(1,0,0,1,0,0);
 if(portrait){g.translate(590,0);g.rotate(Math.PI/2)}
 g.drawImage(bg,0,0);g.translate(M,M);
 st.balls.forEach(b=>b.in||ball(b));efeitos();
 if(myTurn())guide();
 }
 if(st.solo){
  const resto=st.balls.filter(b=>b.n&&!b.in).length;
  set('p0',st.names[0]+'\n'+resto+(resto===1?' bola':' bolas'));set('p1','Tacadas\n'+st.tacadas);
  $('p0').classList.remove('turn');$('p1').classList.remove('turn');
  set('score',fmt(Math.round(((st.winner===null?Date.now():st.t1)-st.t0)/1000)));
 }else{
  for(const i of [0,1]){
   const gr=st.group[i];
   set('p'+i,st.names[i]+'\n'+(gr?`${gr}: ${left(gr)}`:'—'));
   $('p'+i).classList.toggle('turn',st.winner===null&&st.turn===i);
  }
  set('score',`${wins(0)} x ${wins(1)}`);
 }
 set('hud',st.msg);
 $('fim').hidden=st.winner===null;
 if(st.winner!==null)fim();
}
const wins=i=>hist.filter(h=>h.a===st.names[i]&&h.b===st.names[1-i]).length;
function set(id,t){const el=$(id);if(el.dataset.t!==t){el.dataset.t=t;el.innerText=t}}
function show(game){$('menu').hidden=game;$('game').hidden=!game}
function status(t){$('status').textContent=t}
let invite='';
const icon=()=>$('mute').textContent=Som.mudo?'🔇':'🔊';
$('mute').onclick=()=>{Som.alternar();icon()};
icon();
$('share').onclick=()=>{
 if(navigator.share)navigator.share({title:'Sinuquinha Clube',url:invite}).catch(()=>{});
 else navigator.clipboard?.writeText(invite).then(()=>status('Link copiado'),()=>status(invite));
};
let last=0,acc=0;
function loop(t){
 acc+=Math.min(100,t-last);last=t;
 while(acc>=16.66){
  acc-=16.66;
  for(let i=0;i<8&&moving;i++){
   step();
   if(st.balls.every(b=>b.in||(!b.vx&&!b.vy))){moving=false;if(shot.local){resolve();send({t:'sync',state:st})}}
  }
 }
 if(pending&&!moving){st=pending;pending=null;if(st.winner!==null)record()}
 draw();requestAnimationFrame(loop);
}
st=newState();
if(load('v3d',false))vista(true);
if(location.hash){$('code').value=location.hash.slice(1);if(load('name',''))$('join').click()}
requestAnimationFrame(loop);
