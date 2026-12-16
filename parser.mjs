export function parse(input){
 const scenes=[{name:"Scene 1",lines:[]}], warnings=[];let scene=scenes[0], speaker=null, last=null;
 const rows=input.split(/\r?\n/);const known=new Set(rows.map(s=>s.match(/^\s*([\p{L}][\p{L} .'-]{0,39}):\s*/u)?.[1]?.trim().toUpperCase()).filter(Boolean));
 for(let i=0;i<rows.length;i++){let s=rows[i].trim();if(!s)continue;
 if(/^(ACT|SCENE)\b/i.test(s)){if(!scene.lines.length&&scenes.length===1)scene.name=s;else{scene={name:s,lines:[]};scenes.push(scene)}speaker=null;last=null;continue}
 if(/^\(.*\)$|^\[.*\]$/.test(s))continue;
 const m=s.match(/^([\p{L}][\p{L} .'-]{0,39}):\s*(.*)$/u);
 if(m||known.has(s.toUpperCase())||(/^[A-Z][A-Z .'-]{1,39}$/.test(s)&&rows[i+1]?.trim())){speaker=(m?m[1]:s).trim().toUpperCase();last=null;s=m?m[2].trim():"";if(!m&&!known.has(speaker))warnings.push(`Line ${i+1}: inferred heading ${speaker}`);if(!s)continue}
 if(!speaker){warnings.push(`Line ${i+1}: unassigned: ${s}`);continue}
 if(last)last.text+=" "+s;else{last={speaker,text:s};scene.lines.push(last)}
 }
 return {scenes:scenes.filter(s=>s.lines.length),warnings,characters:[...new Set(scenes.flatMap(s=>s.lines.map(l=>l.speaker)))]}
}
export const fixture="SCENE ONE — THE STATION\nARTHUR: What time is the last train?\nMARGARET: It left twenty minutes ago.\nFRANK: There hasn't been a train through here since Tuesday.\nARTHUR: Margaret, what day is it?\nMARGARET: Thursday.\nFRANK: That's what I thought yesterday.\n(The station clock stops.)\nARTHUR: Did either of you hear that?\nMARGARET: Hear what?\nFRANK: Exactly.\nARTHUR: I'm going to speak to the stationmaster.\nMARGARET: Frank is the stationmaster.\nFRANK: Not since Tuesday.";
