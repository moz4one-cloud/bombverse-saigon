"use strict";
const assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path");
if(!globalThis.crypto)globalThis.crypto=require("node:crypto").webcrypto;
const B=require("./core.js"), root=path.resolve(__dirname,"..");
const artifacts={ronke:JSON.parse(fs.readFileSync(path.join(root,"deploy-saigon-v1/characters.json"))),badge:JSON.parse(fs.readFileSync(path.join(root,"deploy-saigon-v1/items.json")))};
const word=n=>BigInt(n).toString(16).padStart(64,"0"),h="0x"+"a".repeat(64),hex=n=>"0x"+BigInt(n).toString(16);
function runtime(k){let r=artifacts[k].runtime.slice(2);for(const ref of artifacts[k].refs){let i=ref.start*2;r=r.slice(0,i)+word(B.OWNER)+r.slice(i+64)}return "0x"+r}
function string(v){let b=Buffer.from(v);return "0x"+word(32)+word(b.length)+b.toString("hex").padEnd(Math.ceil(b.length/32)*64,"0")}
const fetcher=async u=>{const file=path.join(root,"metadata/saigon-v1",u.slice(B.BASE.length));return{ok:fs.existsSync(file),arrayBuffer:async()=>fs.readFileSync(file)}};
const storage=()=>{let m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
function fake(opts={}){let sends=0,last,rs={ronke:{open:false,minted:0,owned:0},badge:{open:false,minted:0,owned:0}};
return{rs,get sends(){return sends},request:async({method,params})=>{
 if(method==="eth_chainId")return opts.chain??B.CHAIN;
 if(method==="eth_accounts"||method==="eth_requestAccounts")return [opts.owner??B.OWNER];
 if(method==="eth_blockNumber")return "0x123";
 if(method==="eth_getCode"){let k=Object.keys(B.C).find(k=>B.C[k].address===params[0]);return opts.badCode?"0x00":runtime(k)}
 if(method==="eth_call"){let k=Object.keys(B.C).find(k=>B.C[k].address===params[0].to),x=rs[k],sel=params[0].data.slice(2,10);
 if(sel==="0e89341c")return string(B.BASE+"items/1.json");
 if(sel==="c87b56dd")return string(B.BASE+"characters/15.json");
 const values={"8da5cb5b":B.OWNER,"61d027b3":B.OWNER,"ff2ad8e4":2,"7dc0bf3f":x.minted,"e6a72acf":0,"40fcc7e8":x.open?1:0,"ff93e212":x.owned,"00fdd58e":x.owned,"6352211e":B.OWNER,"2acde78d":15};
 if(!Object.hasOwn(values,sel))throw Error("Unknown selector "+sel);return "0x"+word(values[sel])}
 if(method==="eth_estimateGas")return "0x20000";
 if(method==="eth_gasPrice")return opts.price??hex(21000000000);
 if(method==="eth_getBalance")return hex(4000000000000000000n);
 if(method==="eth_sendTransaction"){sends++;last=params[0];if(opts.error)throw opts.error;let k=Object.keys(B.C).find(k=>B.C[k].address===last.to);let a=["open","mint","close"].find(a=>B.calldata(k,a)===last.data);assert.ok(a);if(a==="mint"){rs[k].owned++;rs[k].minted++}else rs[k].open=a==="open";return h}
 if(method==="eth_getTransactionReceipt")return {transactionHash:h,from:B.OWNER,to:last.to,status:opts.failed?"0x0":"0x1",blockNumber:"0x124"};
 if(method==="eth_getTransactionByHash")return {hash:h,from:B.OWNER,to:last.to,value:"0x0",input:last.data};
 throw Error("Unexpected method "+method)
}}}
(async()=>{
 await B.metadata(fetcher);
 for(const k of Object.keys(B.C))assert.equal(await B.sha(runtime(k)),B.C[k].hash);
 assert.equal(B.calldata("ronke","open"),"0x96001d77"+word(15)+word(0)+word(1));
 assert.equal(B.calldata("badge","mint"),"0x1b2ef1ca"+word(1)+word(1));
 const p=fake(),s=storage();
 await assert.rejects(B.prepare(fake({chain:"0x7e4"}),"ronke","open",s,fetcher),/Wrong network/);
 await assert.rejects(B.prepare(fake({owner:"0x"+"b".repeat(40)}),"ronke","open",s,fetcher),/developer wallet/);
 await assert.rejects(B.prepare(fake({badCode:true}),"ronke","open",s,fetcher),/Runtime mismatch/);
 await assert.rejects(B.prepare(fake({price:"0xffffffffffff"}),"ronke","open",s,fetcher),/ceiling/);
 await assert.rejects(B.prepare(p,"ronke","mint",s,fetcher),/does not permit/);
 await assert.rejects(B.prepare(p,"ronke","open",s,async()=>({ok:true,arrayBuffer:async()=>Buffer.from("bad")})),/integrity mismatch/);
 for(const k of ["ronke","badge"]){for(const a of ["open","mint","close"]){
  const r=await B.prepare(p,k,a,s,fetcher);
  await assert.rejects(B.send(p,{...r,tx:{...r.tx,data:"0x00"}},s,fetcher),/Payload changed/);
  await B.send(p,r,s,fetcher);
  await assert.rejects(B.send(p,r,s,fetcher),/Unresolved/);
  await B.verify(p,s,h);
  if(a==="open")await assert.rejects(B.prepare(p,k==="ronke"?"badge":"ronke","open",storage(),fetcher),/does not permit/);
 }}
 assert.equal(p.sends,6);const result=await B.state(p);assert.equal(result.ronke.owned,1);assert.equal(result.badge.owned,1);assert.equal(result.ronke.open,false);assert.equal(result.badge.open,false);
 const unknown=fake({error:Error("transport")}),u=storage(),ur=await B.prepare(unknown,"ronke","open",u,fetcher);await assert.rejects(B.send(unknown,ur,u,fetcher),/Uncertain/);assert.ok(B.journal(u).pending);await assert.rejects(B.send(unknown,ur,u,fetcher),/Unresolved/);
 const cancel=fake({error:Object.assign(Error("rejected"),{code:4001})}),cs=storage(),cr=await B.prepare(cancel,"ronke","open",cs,fetcher);await assert.rejects(B.send(cancel,cr,cs,fetcher),/cancelled/);assert.equal(B.journal(cs).pending,null);
 console.log("MINT_MOCK_SAFETY_OK six-step lifecycle, runtime/metadata, exact payload, fee, rejection and pending lock");
})().catch(e=>{console.error(e);process.exitCode=1});
