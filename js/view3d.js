// Visão 3D: só desenha. Física, regras e rede continuam em game.js.
const View3D=(()=>{
 const tela=document.getElementById('cv3'),ov=document.createElement('canvas');
 let ativa=false,ren,cena,cam,texOv,tam='';
 const bolas=[];
 const textura=c=>{const t=new THREE.CanvasTexture(c);t.minFilter=THREE.LinearFilter;return t};
 function pele(n){
  const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
  x.fillStyle=n>8?COL[0]:COL[n];x.fillRect(0,0,256,128);
  if(n>8){x.fillStyle=COL[n-8];x.fillRect(0,34,256,60)}
  x.font='bold 24px Montserrat,sans-serif';x.textAlign='center';x.textBaseline='middle';
  for(const u of [64,192]){
   x.fillStyle=n?'#fff':'#d8262c';x.beginPath();x.arc(u,64,n?20:6,0,7);x.fill();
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
  add(plano,new THREE.MeshBasicMaterial({map:textura(bg),transparent:true}),0,0,0);
  const madeira=new THREE.MeshPhongMaterial({color:0x743823,shininess:40});
  add(new THREE.BoxGeometry(bg.width,60,bg.height),new THREE.MeshPhongMaterial({color:0x3a1c10}),0,-31,0);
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
  const esfera=new THREE.SphereGeometry(R,28,20),disco=new THREE.CircleGeometry(R,20);disco.rotateX(-Math.PI/2);
  const sombra=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false});
  for(let n=0;n<16;n++)bolas[n]={m:add(esfera,new THREE.MeshPhongMaterial({map:pele(n),shininess:90,specular:0x666666}),0,R,0),s:add(disco,sombra,0,.5,0)};
  ov.width=bg.width;ov.height=bg.height;texOv=textura(ov);
  const topo=add(plano,new THREE.MeshBasicMaterial({map:texOv,transparent:true,depthTest:false,depthWrite:false}),0,R,0);
  topo.renderOrder=1;
 }
 // afasta a câmera até a mesa inteira caber; em tela em pé, olha pela cabeceira
 function enquadrar(w,h){
  ren.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();
  const emPe=innerHeight>innerWidth,el=emPe?1.05:.9;
  let d=1500;
  for(let k=0;k<5;k++){
   cam.position.set(emPe?-d*Math.cos(el):0,d*Math.sin(el),emPe?0:d*Math.cos(el));
   cam.lookAt(0,0,0);cam.updateMatrixWorld();
   let m=0;
   for(const x of [-545,545])for(const z of [-295,295]){const p=new THREE.Vector3(x,20,z).project(cam);m=Math.max(m,Math.abs(p.x),Math.abs(p.y))}
   d*=m/.98;
  }
 }
 return{
  ov,
  get ativa(){return ativa},
  ligar(on,bg){
   try{if(on&&!ren)init(bg);ativa=on}catch(e){console.warn('3D indisponível',e);ren=null;ativa=false}
   tela.hidden=!ativa;tam='';return ativa;
  },
  desenhar(lista){
   if(!tela.offsetParent&&tam)return;
   const emPe=innerHeight>innerWidth,w=Math.round(Math.min(innerWidth-64,1000)),
    h=Math.round(Math.max(220,Math.min(innerHeight-235,emPe?w*2:w*.62)));
   if(tam!==w+'x'+h){tam=w+'x'+h;enquadrar(w,h)}
   for(const b of lista){
    const {m,s}=bolas[b.n],x=b.x-500,z=b.y-250,dx=x-m.position.x,dz=z-m.position.z,d=Math.hypot(dx,dz);
    m.visible=s.visible=!b.in;
    if(d>.01&&d<40)m.rotateOnWorldAxis(new THREE.Vector3(dz/d,0,-dx/d),d/R);
    m.position.set(x,R,z);s.position.set(x+3,.5,z+4);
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
})();
