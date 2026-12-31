import WebSocket from 'ws';
const url='ws://127.0.0.1:5199/ws';
const mk=(name)=>new Promise(res=>{const ws=new WebSocket(url);const got=[];ws.on('message',d=>got.push(JSON.parse(d)));ws.on('open',()=>ws.send(JSON.stringify({t:'hi',ref:'voicetest',m:{n:name}})));setTimeout(()=>res({ws,got}),300);});
const state=(x,z)=>['s',Date.now()%1e8,0,0,0,x,0,z,0,0,0,1,0,0,0,0,0,0,x,0,z,0,0,0];
const A=await mk('VoiceA'),B=await mk('VoiceB'),C=await mk('VoiceC');
const idOf=g=>g.find(m=>m.t==='w')?.id;
const [a,b,c]=[idOf(A.got),idOf(B.got),idOf(C.got)]; console.log('ids',a,b,c);
A.ws.send(JSON.stringify(state(0,0)));B.ws.send(JSON.stringify(state(10,0)));C.ws.send(JSON.stringify(state(500,0)));
await new Promise(r=>setTimeout(r,200));
A.ws.send(JSON.stringify({t:'voice',on:1}));B.ws.send(JSON.stringify({t:'voice',on:1}));
await new Promise(r=>setTimeout(r,200));
console.log('B saw A voice',B.got.some(m=>m.t==='voice'&&m.id===a&&m.on===1));
// near + both on: offer relayed
A.ws.send(JSON.stringify({t:'rtc',to:b,d:{type:'offer',sdp:'x'.repeat(3000)}}));
await new Promise(r=>setTimeout(r,200));
console.log('near offer relayed',B.got.some(m=>m.t==='rtc'&&m.from===a));
// C voice off: not relayed to C
A.ws.send(JSON.stringify({t:'rtc',to:c,d:{type:'offer',sdp:'y'}}));
await new Promise(r=>setTimeout(r,200));
console.log('voice-off blocked',!C.got.some(m=>m.t==='rtc'));
// C turns on but far: offer blocked
C.ws.send(JSON.stringify({t:'voice',on:1}));await new Promise(r=>setTimeout(r,150));
A.ws.send(JSON.stringify({t:'rtc',to:c,d:{type:'offer',sdp:'z'}}));
await new Promise(r=>setTimeout(r,200));
console.log('far offer blocked',!C.got.some(m=>m.t==='rtc'));
// welcome voices list for late joiner
const D=await mk('VoiceD');console.log('welcome voices',D.got.find(m=>m.t==='w')?.voices);
process.exit(0);
