// Sons reais: coloque os arquivos em assets/sons/ e preencha os caminhos abaixo.
// Enquanto o caminho estiver vazio, o som é sintetizado.
const Som=(()=>{
 const ARQUIVOS={tacada:'',bola:'',tabela:'',cacapa:''}; // ex.: bola:'assets/sons/bola.mp3'
 const SINTESE={tacada:[1200,.06],bola:[2800,.04],tabela:[350,.09],cacapa:[170,.3]}; // [Hz, segundos]
 const buffers={};let ac,ruido,mudo=false;
 try{mudo=localStorage.getItem('mudo')==='true'}catch{}
 addEventListener('pointerdown',()=>{
  if(!ac){
   ac=new AudioContext();
   ruido=ac.createBuffer(1,ac.sampleRate/2,ac.sampleRate);
   const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
   for(const [n,url] of Object.entries(ARQUIVOS))if(url)fetch(url).then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(b=>buffers[n]=b).catch(()=>{});
  }
  ac.resume();
 });
 function tocar(nome,vol=1){
  if(!ac||mudo||vol<.02)return;
  const t=ac.currentTime,s=ac.createBufferSource(),g=ac.createGain();
  g.gain.value=Math.min(vol,1);
  g.connect(ac.destination);
  if(buffers[nome]){s.buffer=buffers[nome];s.playbackRate.value=.95+Math.random()*.1;s.connect(g);s.start(t);return}
  const [freq,dur]=SINTESE[nome],filtro=ac.createBiquadFilter();
  s.buffer=ruido;filtro.type='bandpass';filtro.frequency.value=freq;filtro.Q.value=6;
  g.gain.setValueAtTime(Math.min(vol*3,2),t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(filtro).connect(g);s.start(t);s.stop(t+dur);
 }
 return{tocar,get mudo(){return mudo},alternar(){mudo=!mudo;try{localStorage.setItem('mudo',mudo)}catch{}}};
})();
