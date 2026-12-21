export const RATE=24000;
export const VOICES=[
 "bm_george","bf_emma","bm_lewis","bf_isabella","bm_daniel","bf_alice","bm_fable","bf_lily",
 "am_michael","af_heart","am_adam","af_bella","am_echo","af_nicole","am_eric","af_sarah","am_fenrir","af_sky","am_liam","af_alloy","am_onyx","af_aoede","am_puck","af_jessica","am_santa","af_kore","af_nova","af_river"
];
export const PACING={
  sitcom:{gap:0.13,scene:1.1,speed:1.04},
  table:{gap:0.30,scene:1.5,speed:1},
  dramatic:{gap:0.65,scene:2,speed:0.94}
};
export function gapBefore(line,previous,mode="sitcom"){
  const p=PACING[mode]??PACING.sitcom;
  if(Number.isFinite(line.pause)) return Math.max(0,Math.min(5,line.pause));
  if(!previous)return 0;
  if(line.sceneIndex!==previous.sceneIndex)return p.scene;
  const cues=(line.notes??[]).join(" ");
  if(/\b(?:long pause|silence|long beat)\b/i.test(cues))return 1.4;
  if(/\b(?:beat|pause|hesitates)\b/i.test(cues))return .65;
  if(/\b(?:interrupt|quickly|immediately)\b/i.test(cues)||/[—–-]$/.test(previous.text))return .05;
  return p.gap;
}
export function trimAudio(samples,rate=RATE){
  let a=0,b=samples.length;
  while(a<b&&Math.abs(samples[a])<0.003)a++;
  while(b>a&&Math.abs(samples[b-1])<0.003)b--;
  if(a===b)throw Error("Silent audio");
  const lead=Math.round(rate*.025),tail=Math.round(rate*.05);
  return samples.slice(Math.max(0,a-lead),Math.min(samples.length,b+tail));
}
export function joinAudio(parts,rate=RATE){
  const starts=[];let length=0;
  for(const part of parts){length+=Math.round(Math.max(0,part.gap||0)*rate);starts.push(length/rate);length+=part.audio.length;}
  const pcm=new Int16Array(length);let offset=0;
  for(const p of parts){
    offset+=Math.round(Math.max(0,p.gap||0)*rate);
    let peak=0;for(const s of p.audio)peak=Math.max(peak,Math.abs(s));
    const gain=Math.min(1.5,.87/Math.max(peak,.001));
    for(let i=0;i<p.audio.length;i++)pcm[offset+i]=Math.round(Math.max(-1,Math.min(1,p.audio[i]*gain))*32767);
    offset+=p.audio.length;
  }
  return {pcm,starts};
}
export function makeWav(samples,rate=RATE){
  const buffer=new ArrayBuffer(44+samples.length*2),v=new DataView(buffer);
  const str=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
  str(0,"RIFF");v.setUint32(4,36+samples.length*2,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,samples.length*2,true);
  samples.forEach((s,i)=>v.setInt16(44+i*2,s,true));return new Blob([buffer],{type:"audio/wav"});
}
