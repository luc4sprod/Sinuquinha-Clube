// Visão 3D: só desenha. Física, regras e rede continuam em game.js.
const View3D=(()=>{
 const tela=document.getElementById('cv3'),ov=document.createElement('canvas');
 let ativa=false,ren,cena,cam,texOv,tam='',vista='',giro=0,incl=0,girando=false,arrasto=null;
 const botao=document.getElementById('girar');
 const bolas=[];
 const textura=c=>{const t=new THREE.CanvasTexture(c);t.minFilter=THREE.LinearFilter;return t};
 function pele(n){
  const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
  x.fillStyle=n>8?COL[0]:COL[n];x.fillRect(0,0,256,128);
  if(n>8){x.fillStyle=COL[n-8];x.fillRect(0,34,256,60)}
  x.font='bold 30px Montserrat,sans-serif';x.textAlign='center';x.textBaseline='middle';
  for(const u of [64,192]){
   x.fillStyle=n?'#fff':'#d8262c';x.beginPath();x.arc(u,64,n?26:7,0,7);x.fill();
   if(n){x.fillStyle='#000';x.fillText(n,u,65)}
  }
  return textura(c);
 }
 function add(geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);cena.add(m);return m}
 function init(bg){
  ren=new THREE.WebGLRenderer({canvas:tela,antialias:true,alpha:true});
  ren.setPixelRatio(Math.min(devicePixelRatio,2));
  cena=new THREE.Scene();cam=new THREE.PerspectiveCamera(38,1,10,6000);
  cena.add(new THREE.HemisphereLight(0xffffff,0x223322,.85));
  const sol=new THREE.DirectionalLight(0xffffff,.55);sol.position.set(-200,600,150);cena.add(sol);
  const plano=new THREE.PlaneGeometry(bg.width,bg.height);plano.rotateX(-Math.PI/2);
  const furada=document.createElement('canvas');furada.width=bg.width;furada.height=bg.height;
  const f=furada.getContext('2d');f.drawImage(bg,0,0);f.globalCompositeOperation='destination-out';
  for(const [px,py] of POCKETS){f.beginPath();f.arc(px+M,py+M,25,0,7);f.fill()}
  add(plano,new THREE.MeshBasicMaterial({map:textura(furada),alphaTest:.5,transparent:true}),0,0,0);
  const madeira=new THREE.MeshPhongMaterial({color:0x743823,shininess:40});
  const lado=new THREE.MeshPhongMaterial({color:0x3a1c10});
  for(const s of [-1,1]){
   add(new THREE.BoxGeometry(bg.width,60,4),lado,0,-31,s*(bg.height/2-2));
   add(new THREE.BoxGeometry(4,60,bg.height),lado,s*(bg.width/2-2),-31,0);
  }
  for(const s of [-1,1]){
   add(new THREE.BoxGeometry(bg.width,20,18),madeira,0,10,s*(bg.height/2-9));
   add(new THREE.BoxGeometry(18,20,bg.height-36),madeira,s*(bg.width/2-9),10,0);
  }
  const borracha=new THREE.MeshPhongMaterial({color:0x1c7444});
  const tabela=pts=>{
   const f=new THREE.Shape(pts.map(([u,v])=>new THREE.Vector2(u-bg.width/2,bg.height/2-v)));
   const geo=new THREE.ExtrudeGeometry(f,{depth:13,bevelEnabled:false});geo.rotateX(-Math.PI/2);add(geo,borracha,0,0,0);
  };
  const L=[[59,0],[523,0],[519,15],[75,15]],S=[[59,0],[531,0],[515,15],[75,15]];
  for(const i of [0,1]){
   for(const j of [0,1])tabela(L.map(([u,v])=>[i?bg.width-u:u,j?bg.height-30-v:30+v]));
   tabela(S.map(([u,v])=>[i?bg.width-30-v:30+v,u]));
  }
  // caçapas com profundidade: parede em degradê, fundo e aro
  const grad=document.createElement('canvas');grad.width=4;grad.height=64;
  const gx=grad.getContext('2d'),gr=gx.createLinearGradient(0,0,0,64);gr.addColorStop(0,'#6b4226');gr.addColorStop(.6,'#1c0f08');gr.addColorStop(1,'#000');gx.fillStyle=gr;gx.fillRect(0,0,4,64);
  const parede=new THREE.MeshBasicMaterial({map:textura(grad),side:THREE.BackSide}),preto=new THREE.MeshBasicMaterial({color:0});
  const couro=new THREE.MeshPhongMaterial({color:0x8a6234,shininess:60});
  for(const [px,py] of POCKETS){
   const x=px-500,z=py-250;
   add(new THREE.CylinderGeometry(25,22,48,28,1,true),parede,x,-24,z);
   add(new THREE.CircleGeometry(22,28),preto,x,-48,z).rotation.x=-Math.PI/2;
   add(new THREE.TorusGeometry(26,3,8,36),couro,x,1,z).rotation.x=Math.PI/2;
  }
  const marca=new THREE.MeshBasicMaterial({color:0xf4f1ea}),ponto=new THREE.CircleGeometry(4,4);ponto.rotateX(-Math.PI/2);
  for(const s of [-1,1]){
   for(const i of [125,250,375,625,750,875])add(ponto,marca,i-500,20.5,s*286);
   for(const i of [125,250,375])add(ponto,marca,s*536,20.5,i-250);
  }
  const esfera=new THREE.SphereGeometry(R,28,20),disco=new THREE.CircleGeometry(R,20);disco.rotateX(-Math.PI/2);
  const sc=document.createElement('canvas');sc.width=sc.height=64;
  const sx=sc.getContext('2d'),sg=sx.createRadialGradient(32,32,6,32,32,32);sg.addColorStop(0,'#000b');sg.addColorStop(1,'#0000');sx.fillStyle=sg;sx.fillRect(0,0,64,64);
  disco.scale(1.6,1,1.6);
  const sombra=new THREE.MeshBasicMaterial({map:textura(sc),transparent:true,depthWrite:false});
  for(let n=0;n<16;n++)bolas[n]={m:add(esfera,new THREE.MeshPhongMaterial({map:pele(n),shininess:130,specular:0x999999}),0,R,0),s:add(disco,sombra,0,.5,0)};
  ov.width=bg.width;ov.height=bg.height;texOv=textura(ov);
  const topo=add(plano,new THREE.MeshBasicMaterial({map:texOv,transparent:true,depthTest:false,depthWrite:false}),0,R,0);
  topo.renderOrder=1;
 }
 // gira em volta da mesa e afasta a câmera até ela caber
 function enquadrar(){
  const emPe=innerHeight>innerWidth,a=(emPe?-Math.PI/2:0)+giro,el=incl||(emPe?1.05:.9);
  let d=1500;
  for(let k=0;k<5;k++){
   cam.position.set(d*Math.cos(el)*Math.sin(a),d*Math.sin(el),d*Math.cos(el)*Math.cos(a));
   cam.lookAt(0,0,0);cam.updateMatrixWorld();
   let m=0;
   for(const x of [-545,545])for(const z of [-295,295]){const p=new THREE.Vector3(x,20,z).project(cam);m=Math.max(m,Math.abs(p.x),Math.abs(p.y))}
   d*=m/.96;
  }
 }
 const api={
  ov,
  get ativa(){return ativa},
  ligar(on,bg){
   try{if(on&&!ren)init(bg);ativa=on}catch(e){console.warn('3D indisponível',e);ren=null;ativa=false}
   tela.hidden=!ativa;botao.hidden=!ativa;tam=vista='';return ativa;
  },
  desenhar(lista){
   if(!tela.offsetParent&&tam)return;
   const emPe=innerHeight>innerWidth,w=Math.round(Math.min(innerWidth-64,1200)),
    h=Math.round(Math.max(220,Math.min(innerHeight-235,emPe?w*2:w*.58)));
   if(tam!==w+'x'+h){tam=w+'x'+h;vista='';ren.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
   if(vista!==giro+'/'+incl){vista=giro+'/'+incl;enquadrar()}
   const agora=performance.now();
   for(const b of lista){
    const {m,s}=bolas[b.n],x=b.x-500,z=b.y-250,u=m.userData;
    if(!b.in){
     const dx=x-m.position.x,dz=z-m.position.z,d=Math.hypot(dx,dz);
     if(d>.01&&d<40)m.rotateOnWorldAxis(new THREE.Vector3(dz/d,0,-dx/d),d/R);
     m.position.set(x,R,z);s.position.set(x+3,.5,z+4);m.visible=s.visible=true;u.viva=true;u.queda=0;
    }else{
     s.visible=false;
     if(!u.viva){m.visible=false;continue}
     u.queda||=agora;
     const k=Math.min(1,(agora-u.queda)/500),[px,py]=POCKETS.reduce((p,q)=>Math.hypot(q[0]-b.x,q[1]-b.y)<Math.hypot(p[0]-b.x,p[1]-b.y)?q:p);
     m.position.x+=(px-500-m.position.x)*.2;m.position.z+=(py-250-m.position.z)*.2;m.position.y=R-48*k*k;
     if(k===1)m.visible=u.viva=false;
    }
   }
   texOv.needsUpdate=true;ren.render(cena,cam);
  },
  ponto(e){
   const r=tela.getBoundingClientRect(),raio=new THREE.Raycaster(),p=new THREE.Vector3();
   raio.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},cam);
   raio.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-R),p);
   return[p.x+500,p.z+250];
  }
 };
 // girar: arraste fora da mesa, com o botão direito, ou em qualquer ponto com ⟳ ligado
 tela.addEventListener('pointerdown',e=>{
  const [x,y]=api.ponto(e);
  if(girando||e.button===2||x<-M||x>W+M||y<-M||y>H+M){arrasto=[e.clientX,e.clientY];tela.setPointerCapture(e.pointerId);e.stopImmediatePropagation()}
 },true);
 tela.addEventListener('pointermove',e=>{
  if(!arrasto)return;
  giro-=(e.clientX-arrasto[0])*.005;
  incl=Math.min(1.5,Math.max(.6,(incl||(innerHeight>innerWidth?1.05:.9))+(e.clientY-arrasto[1])*.004));
  arrasto=[e.clientX,e.clientY];e.stopImmediatePropagation();
 },true);
 for(const k of ['pointerup','pointercancel'])tela.addEventListener(k,()=>arrasto=null,true);
 tela.addEventListener('contextmenu',e=>e.preventDefault());
 tela.addEventListener('dblclick',()=>{if(girando)giro=incl=0});
 botao.onclick=()=>{girando=!girando;botao.setAttribute('aria-pressed',girando)};
 return api;
})();
