const https=require('https'),crypto=require('crypto');
const ROLE=process.env.ROLE||'dakar';
const PING_MS=25*1000;
const WS=[
 {name:'Northflank',url:'wss://p01--xray-vless-ws--spgjj4tnjz2l.code.run/92ffaaf421defbe3'},
 {name:'Germany',url:'wss://yuhwsnode.mars.hosting2030.org/ws-9d4f7a'},
 {name:'Wasmer',url:'wss://python-yuh1287914134.wasmer.app/ws'},
 {name:'Unbroker',url:'wss://ws-1vvz73h.apps.unbroker.cloud/ws-9f3k'},
 {name:'Lagos',url:'wss://lagos-node-kai.sites.naijabase.dev/ws-7f3k9x2'},
 {name:'Finland',url:'wss://sputnt.4evr.sh/e7c527c599e9631c4fe32551'},
].filter(t=>ROLE!=='finland'||t.name!=='Finland');
const HTTP=[
 {name:'Nanpod-XHTTP',url:'https://nanpod-node-sg.gcorecdn.com/xhttp'},
 {name:'TurkeyCDN',url:'https://hokas-tr1-b904c6.gcorecdn.com/'},
 {name:'Turkey2',url:'https://hokas-tr2-ppb9ta7w.gcorecdn.com/'},
];
if(ROLE==='finland')HTTP.push({name:'Dakar',url:'https://systalink-ping-keepalive-cde5b25a.platform-systalink.com/'});
const ts=()=>new Date().toISOString();
function frame(op,payload){
 const mask=crypto.randomBytes(4),len=payload.length;
 let head;
 if(len<126){head=Buffer.alloc(2);head[1]=0x80|len;}
 else if(len<65536){head=Buffer.alloc(4);head[1]=0x80|126;head.writeUInt16BE(len,2);}
 else{head=Buffer.alloc(10);head[1]=0x80|127;head.writeBigUInt64BE(BigInt(len),2);}
 head[0]=0x80|op;
 const body=Buffer.from(payload);
 for(let i=0;i<len;i++)body[i]^=mask[i%4];
 return Buffer.concat([head,mask,body]);
}
function connect(t,attempt){
 attempt=attempt||0;
 let settled=false;
 const retry=why=>{if(settled)return;settled=true;const wait=Math.min(60000,5000*Math.pow(2,Math.min(attempt,4)));
  console.log('[ws] '+ts()+' '+t.name+' reconnect in '+(wait/1000)+'s ('+why+')');
  setTimeout(()=>connect(t,attempt+1),wait);};
 const u=new URL(t.url);
 const key=crypto.randomBytes(16).toString('base64');
 const req=https.request({hostname:u.hostname,port:443,path:u.pathname+u.search,method:'GET',headers:{Connection:'Upgrade',Upgrade:'websocket','Sec-WebSocket-Key':key,'Sec-WebSocket-Version':'13','User-Agent':'ws-keepalive-'+ROLE}},res=>{
  console.log('[ws] '+ts()+' '+t.name+' handshake HTTP '+res.statusCode);
  res.resume();res.on('end',()=>retry('http '+res.statusCode));
 });
 req.setTimeout(60000,()=>{req.destroy(new Error('handshake timeout'));});
 req.on('upgrade',(res,socket)=>{
  settled=false;
  console.log('[ws] '+ts()+' '+t.name+' connected '+t.url);
  let buf=Buffer.alloc(0),pongs=0;
  const ping=setInterval(()=>{try{socket.write(frame(0x9,Buffer.from('ka')));}catch(e){}},PING_MS);
  const done=why=>{clearInterval(ping);retry(why);};
  socket.on('data',chunk=>{buf=Buffer.concat([buf,chunk]);
   while(buf.length>=2){const op=buf[0]&0x0f;let len=buf[1]&0x7f,off=2;
    if(len===126){if(buf.length<4)return;len=buf.readUInt16BE(2);off=4;}
    else if(len===127){if(buf.length<10)return;len=Number(buf.readBigUInt64BE(2));off=10;}
    if(buf.length<off+len)return;
    const payload=buf.slice(off,off+len);buf=buf.slice(off+len);
    if(op===0x9){try{socket.write(frame(0xA,payload));}catch(e){}}
    else if(op===0xA){pongs++;if(pongs===1||pongs%12===0)console.log('[ws] '+ts()+' '+t.name+' pong x'+pongs);}
    else if(op===0x8){console.log('[ws] '+ts()+' '+t.name+' close frame');socket.destroy();return;}
   }});
  socket.on('error',e=>done('error '+(e&&e.message)));
  socket.on('close',()=>done('closed'));
 });
 req.on('error',e=>retry('error '+(e&&e.message)));
 req.end();
}
function httpPing(t){
 const started=Date.now();
 const req=https.get(t.url,{headers:{'User-Agent':'ws-keepalive-'+ROLE}},res=>{
  res.resume();res.on('end',()=>console.log('[http] '+ts()+' '+t.name+' -> '+res.statusCode+' ('+(Date.now()-started)+'ms)'));
 });
 req.setTimeout(60000,()=>req.destroy(new Error('timeout')));
 req.on('error',e=>console.log('[http] '+ts()+' '+t.name+' ERROR '+(e&&e.message)));
}
console.log('[ws] '+ts()+' start role='+ROLE+' wsTargets='+WS.map(t=>t.name).join(',')+' httpTargets='+(ROLE==='dakar'?'none':HTTP.map(t=>t.name).join(',')));
const WASMER={name:'Wasmer-HTTP30',url:'https://python-yuh1287914134.wasmer.app/'};httpPing(WASMER);setInterval(()=>httpPing(WASMER),30000);WS.forEach((t,i)=>setTimeout(()=>connect(t,0),i*700));
if(ROLE==='dakar'){console.log('[ws-only] dakar HTTP keepalive disabled; WS long connection only');}else{HTTP.forEach(t=>{httpPing(t);setInterval(()=>httpPing(t),PING_MS);});}
