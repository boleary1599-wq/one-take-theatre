import {parse,fixture} from "./parser.mjs?v=20261221b";
import {RATE,VOICES,PACING,gapBefore,trimAudio,joinAudio,makeWav} from "./performance.mjs?v=20261221b";
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
const cast=new Map(),selected=new Map(),cache=new Map();
let parsed=null,dirty=true,busy=false,cancelled=false,tts=null,pcm=null,wav=null,renderURL=null,auditionURL=null,renderLines=[],renderStarts=[];
const status=t=>$("status").textContent=t;
const voiceName=v=>{const [code,name]=v.split("_");return name[0].toUpperCase()+name.slice(1)+" · "+(code[0]==="b"?"British":"US")+" "+(code[1]==="m"?"M":"F")};
const lock=state=>{
  busy=state;
  document.querySelectorAll("button,input,textarea,select").forEach(n=>{if(!["cancel","mp3","wav"].includes(n.id))n.disabled=state});
  $("generate").disabled=state||dirty||!parsed?.characters.length||parsed.characters.length>20;
  $("cancel").hidden=!state;
  $("mp3").disabled=state||!pcm;$("wav").disabled=state||!wav;
};
function changed(){
  dirty=true;$("generate").disabled=true;
  $("summary").textContent="Script changed. Analyse again before generating.";
}
$("script").addEventListener("input",changed);
$("file").addEventListener("change",async()=>{try{if($("file").files[0]){$("script").value=await $("file").files[0].text();analyse()}}catch(e){$("summary").textContent="Could not open file: "+e.message}finally{$("file").value=""}});
$("example").onclick=()=>{$("script").value=fixture;analyse()};
$("parse").onclick=analyse;
function autoCast(prefer="b",preserve=false){
  const ordered=[...VOICES.filter(v=>v.startsWith(prefer)),...VOICES.filter(v=>!v.startsWith(prefer))];
  const used=new Set(preserve?parsed.characters.map(n=>cast.get(n)?.voice).filter(Boolean):[]);
  for(const name of parsed.characters){
    if(preserve&&cast.has(name))continue;
    const voice=ordered.find(v=>!used.has(v));if(!voice)break;
    const previous=cast.get(name);
    cast.set(name,{voice,speed:previous?.speed??1});used.add(voice);
  }
}
function showCast(){
  const node=$("cast");node.replaceChildren();
  for(const name of parsed.characters){
    const info=cast.get(name);
    const row=el("div");row.className="castrow";
    const title=el("strong",name);
    const sel=el("select");sel.setAttribute("aria-label",name+" voice");
    for(const v of VOICES)sel.add(new Option(voiceName(v),v));sel.value=info.voice;
    sel.onchange=()=>{info.voice=sel.value;status("Cast updated. Generate to hear the change.")};
    const speed=el("input");speed.type="number";speed.min=".75";speed.max="1.25";speed.step=".05";speed.value=info.speed;speed.title="Character speaking rate";speed.setAttribute("aria-label",name+" speed");
    speed.onchange=()=>{const n=Number(speed.value);info.speed=Number.isFinite(n)?Math.min(1.25,Math.max(.75,n)):1;speed.value=info.speed};
    const audition=el("button","Hear");audition.setAttribute("aria-label","Audition "+name);audition.onclick=()=>auditionVoice(name);
    row.append(title,sel,speed,audition);node.append(row);
  }
}
$("autoUK").onclick=()=>{autoCast("b");showCast()};
$("autoUS").onclick=()=>{autoCast("a");showCast()};
function sceneKey(s,i){return s.name+" · "+i}
function showScenes(){
  $("scenes").replaceChildren();
  parsed.scenes.forEach((s,i)=>{
    const label=el("label");label.className="scene";
    const cb=el("input");cb.type="checkbox";cb.checked=selected.get(sceneKey(s,i))!==false;
    cb.onchange=()=>selected.set(sceneKey(s,i),cb.checked);
    const name=el("span",s.name+" ("+s.lines.length+" lines)");
    label.append(cb,name);$("scenes").append(label);
  });
}
for(const id of ["all","none"])$(id).onclick=()=>{parsed.scenes.forEach((s,i)=>selected.set(sceneKey(s,i),id==="all"));showScenes()};
function showDialogue(){
  const preview=$("preview");preview.replaceChildren();
  parsed.scenes.forEach((s)=>{
    const heading=el("div",s.name);heading.className="scenehead";preview.append(heading);
    s.lines.forEach((l,i)=>{
      const row=el("div");row.className="line";
      const speaker=el("strong",l.speaker);
      const dialogue=el("div");
      if(l.notes.length){const cue=el("span",l.notes.join(" · "));cue.className="cue";dialogue.append(cue)}
      const field=el("textarea");field.rows=2;field.value=l.text;field.setAttribute("aria-label",l.speaker+" dialogue "+(i+1));field.oninput=()=>{l.text=field.value};dialogue.append(field);
      const label=el("label","Pause before");const pause=el("select");
      for(const [name,value] of [["Auto","auto"],["No beat","0.05"],["Short","0.25"],["Beat","0.65"],["Long","1.4"],["2 seconds","2"]])pause.add(new Option(name,value));
      pause.value=l.pause===undefined?"auto":String(l.pause);pause.onchange=()=>{l.pause=pause.value==="auto"?undefined:Number(pause.value)};label.append(pause);
      row.append(speaker,dialogue,label);preview.append(row);
    });
  });
}
function analyse(){
  parsed=parse($("script").value);parsed.directions??=[];for(const scene of parsed.scenes)for(const line of scene.lines)line.notes??=[];dirty=false;
  const count=parsed.scenes.reduce((n,s)=>n+s.lines.length,0);
  $("summary").textContent=parsed.characters.length+" characters · "+parsed.scenes.length+" scenes · "+count+" dialogue lines · "+parsed.directions.length+" standalone directions omitted";
  $("workspace").hidden=!count;
  if(!count){$("summary").textContent+=". No dialogue found. Use character names followed by a colon.";return}
  if(parsed.characters.length>20){
    $("summary").textContent+=". More than 20 characters: shorten the script to a 20-character cast."; $("workspace").hidden=true;return;
  }
  autoCast("b",true);showCast();showScenes();showDialogue();
  $("warnings").hidden=!parsed.warnings.length;
  $("warnings").textContent=parsed.warnings.length?parsed.warnings.length+" parser warning(s) — check before rendering:\n"+parsed.warnings.join("\n"):"";
  status("Ready. Choose scenes and voices, then generate.");
  lock(false);
}
async function model(){
  if(!tts){
    status("Loading Kokoro in your browser. The first download can take a minute.");
    const {KokoroTTS}=await import("https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js");
    tts=await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX",{dtype:"q8",device:"wasm"});
  }
  return tts;
}
async function speak(text,voice,speed,trim){
  const key=JSON.stringify([text,voice,speed,trim]);
  if(cache.has(key))return cache.get(key);
  const engine=await model();
  const result=await engine.generate(text,{voice,speed});
  const a=result.audio;
  if(!a?.length||result.sampling_rate!==RATE||!a.every(Number.isFinite)||!a.some(s=>Math.abs(s)>.001))throw Error("Invalid audio from "+voiceName(voice));
  const audio=trim?trimAudio(a):a;
  // Keep a bounded cache so alternate edits need not regenerate every unchanged line.
  cache.set(key,audio);while(cache.size>80)cache.delete(cache.keys().next().value);
  return audio;
}
function speedFor(info){return Math.round(Math.min(1.35,Math.max(.7,info.speed*PACING[$("pace").value].speed))*100)/100}
$("cancel").onclick=()=>{cancelled=true;status("Cancelling after the current voice line…")};
async function auditionVoice(name){
  if(busy)return;
  lock(true);cancelled=false;
  try{
    const line=parsed.scenes.flatMap(s=>s.lines).find(l=>l.speaker===name&&l.text.trim());
    if(!line)throw Error("No spoken line for "+name);
    const info=cast.get(name);status("Auditioning "+name+"…");
    const audio=await speak(line.text,info.voice,speedFor(info),$("trim").checked);
    if(cancelled){status("Audition cancelled.");return}
    const result=makeWav(joinAudio([{audio,gap:0}]).pcm);
    if(auditionURL)URL.revokeObjectURL(auditionURL);
    auditionURL=URL.createObjectURL(result);$("auditionPlayer").src=auditionURL;$("auditionPlayer").hidden=false;
    try{await $("auditionPlayer").play()}catch{}
    status("Audition ready: "+name);
  }catch(e){status("Audition failed: "+e.message)}
  finally{lock(false)}
}
$("generate").onclick=async()=>{
  if(busy||dirty)return;
  const dialogue=parsed.scenes.flatMap((s,i)=>selected.get(sceneKey(s,i))===false?[]:s.lines.filter(l=>l.text.trim()).map(l=>({...l,sceneIndex:i,sceneName:s.name})));
  if(!dialogue.length){status("Select at least one scene with dialogue.");return}
  const used=[...new Set(dialogue.map(l=>l.speaker))].map(n=>cast.get(n).voice);
  if(new Set(used).size!==used.length){status("Assign distinct voices to the selected scene's characters.");return}
  if(parsed.warnings.length&&!confirm("Review parser warnings. Continue with the dialogue shown?"))return;
  const pace=$("pace").value,trim=$("trim").checked;
  lock(true);cancelled=false;$("progress").hidden=false;$("progress").max=dialogue.length;$("progress").value=0;
  $("player").pause();$("auditionPlayer").pause();
  try{
    await model();
    const parts=[];
    for(let i=0;i<dialogue.length;i++){
      if(cancelled)break;
      const l=dialogue[i],info=cast.get(l.speaker);
      status(`Generating ${i+1} of ${dialogue.length} · ${l.speaker} · ${l.sceneName}`);
      const audio=await speak(l.text,info.voice,speedFor(info),trim);
      parts.push({audio,gap:gapBefore(l,dialogue[i-1],pace)});
      $("progress").value=i+1;
    }
    if(cancelled){status("Generation cancelled. Previous complete render retained.");return}
    const joined=joinAudio(parts);pcm=joined.pcm;renderStarts=joined.starts;renderLines=dialogue;wav=makeWav(pcm);
    if(renderURL)URL.revokeObjectURL(renderURL);
    renderURL=URL.createObjectURL(wav);$("player").src=renderURL;
    showChapters();
    status(`Read-through ready · ${dialogue.length} lines · ${Math.floor(pcm.length/RATE/60)}m ${Math.floor(pcm.length/RATE%60)}s`);
  }catch(e){status("Generation failed: "+e.message+" — previous complete render retained.");console.error(e)}
  finally{lock(false);$("progress").hidden=true}
};
function showChapters(){
  $("chapters").replaceChildren();$("lineJump").replaceChildren();$("jumpDetails").hidden=false;
  const jump=(i)=>{ $("player").currentTime=renderStarts[i];$("player").play().catch(()=>{}) };
  renderLines.forEach((l,i)=>{
    if(i===0||l.sceneIndex!==renderLines[i-1].sceneIndex){const b=el("button",l.sceneName);b.onclick=()=>jump(i);$("chapters").append(b)}
    const b=el("button",l.speaker+": "+l.text);b.dataset.index=i;b.onclick=()=>jump(i);$("lineJump").append(b);
  });
}
$("player").ontimeupdate=()=>{
  let i=renderStarts.findLastIndex(t=>t<=$("player").currentTime);if(i<0)i=0;
  for(const b of $("lineJump").children)b.classList.toggle("active",Number(b.dataset.index)===i);
};
function download(blob,name){const a=el("a");const url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$("wav").onclick=()=>{if(wav)download(wav,"theatre-readthrough.wav")};
$("mp3").onclick=()=>{
 if(!pcm)return;
 try{
  const encoder=new lamejs.Mp3Encoder(1,RATE,128),chunks=[];
  for(let i=0;i<pcm.length;i+=1152){const data=encoder.encodeBuffer(pcm.subarray(i,i+1152));if(data.length)chunks.push(data)}
  chunks.push(encoder.flush());const b=new Blob(chunks,{type:"audio/mpeg"});if(!b.size)throw Error("Empty MP3");
  download(b,"theatre-readthrough.mp3");status("MP3 encoded.");
 }catch(e){status("MP3 export failed: "+e.message+" — WAV export remains available.")}
};
