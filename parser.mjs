const NAME = /^([\p{L}][\p{L}\p{N} .’'\-]{0,39})(?:\s*\(([^)]+)\))?\s*:\s*(.*)$/u;
const HEADING = /^(?:ACT\s+(?:\d+|[IVX]+|ONE|TWO|THREE|FOUR|FIVE|SIX)\b|SCENE\s+(?:\d+|[IVX]+|ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN)\b|(?:INT|EXT|INT\/EXT|I\/E)\.|(?:CUT TO|FADE IN|FADE OUT|END OF ACT)\b)/i;
const DIRECTIONS = /^(?:\([^)]*\)|\[[^\]]*\])$/;
const cleanName = s => s.trim().replace(/\s+/g," ").toUpperCase();
const standalone = s => /^[\p{Lu}][\p{Lu}\p{N} .’'\-]{1,39}$/u.test(s) && !/[.!?]$/.test(s);
function stripLeading(s) {
  const notes=[];
  while (/^(?:\([^)]*\)|\[[^\]]*\])/.test(s)) {
    const m=s.match(/^(?:\(([^)]*)\)|\[([^\]]*)\])\s*/);
    notes.push(m[1]??m[2]); s=s.slice(m[0].length);
  }
  return {text:s,notes};
}
export function parse(input){
  const scenes=[], warnings=[], directions=[];
  let scene={name:"Scene 1",lines:[]}, speaker=null, last=null, blank=false, pending=[];
  scenes.push(scene);
  const rows=String(input).replace(/\r\n?/g,"\n").split("\n");
  const known=new Set(rows.map(s=>s.trim().match(NAME)?.[1]).filter(Boolean).map(cleanName));
  const addDirection=(text,line)=>{directions.push({text,line});pending.push(text.replace(/^[(\[]|[)\]]$/g,""));};
  for(let i=0;i<rows.length;i++){
    let s=rows[i].trim(), line=i+1;
    if(!s){blank=true;continue}
    if(HEADING.test(s)){
      if(!scene.lines.length)scene.name=s;
      else {scene={name:s,lines:[]};scenes.push(scene)}
      speaker=null;last=null;blank=false;pending=[];continue;
    }
    if(DIRECTIONS.test(s)){addDirection(s,line);last=null;continue}
    const m=s.match(NAME);
    const next=rows.slice(i+1).find(r=>r.trim())?.trim()||"";
    const cue=!m&&(known.has(cleanName(s))||(standalone(s)&&next&&!HEADING.test(next)&&!next.match(NAME)&&!standalone(next)));
    if(m||cue){
      speaker=cleanName(m?m[1]:s);last=null;blank=false;
      if(m?.[2])pending.push(m[2]);
      if(cue&&!known.has(speaker)) warnings.push(`Line ${line}: inferred character heading "${speaker}". Check casting.`);
      s=m?m[3].trim():"";if(!s)continue;
    } else if(blank&&last){
      warnings.push(`Line ${line}: unassigned paragraph (not spoken): ${s}`);
      speaker=null;last=null;blank=false;continue;
    }
    blank=false;
    if(!speaker){warnings.push(`Line ${line}: unassigned (not spoken): ${s}`);continue}
    const cleaned=stripLeading(s);
    pending.push(...cleaned.notes);
    if(!cleaned.text){continue}
    if(last){last.text+=" "+cleaned.text;last.notes.push(...pending);pending=[]}
    else{last={speaker,text:cleaned.text,notes:pending,sourceLine:line};scene.lines.push(last);pending=[]}
  }
  return {scenes:scenes.filter(s=>s.lines.length),warnings,directions,characters:[...new Set(scenes.flatMap(s=>s.lines.map(l=>l.speaker)))]};
}
export const fixture="SCENE ONE — THE STATION\nARTHUR: What time is the last train?\nMARGARET: It left twenty minutes ago.\nFRANK: There hasn't been a train through here since Tuesday.\nARTHUR: Margaret, what day is it?\nMARGARET: Thursday.\nFRANK: That's what I thought yesterday.\n(The station clock stops.)\nARTHUR: Did either of you hear that?\nMARGARET: Hear what?\nFRANK: Exactly.\nARTHUR: I'm going to speak to the stationmaster.\nMARGARET: Frank is the stationmaster.\nFRANK: Not since Tuesday.";
