"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
if(!globalThis.crypto)globalThis.crypto=require("node:crypto").webcrypto;
const B=require("./core.js"),root=path.resolve(__dirname,"..");
const fetcher=async u=>{const file=u.startsWith("./")?path.join(__dirname,u.slice(2)):path.join(root,"metadata/saigon-v1",u.slice(B.BASE.length));return {ok:fs.existsSync(file),arrayBuffer:async()=>fs.readFileSync(file)}};
const storage=()=>{let m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
const h="0x"+"a".repeat(64),ca="0x"+"b".repeat(40),word=n=>BigInt(n).toString(16).padStart(64,"0");
function provider(opts={}){let sends=0;return {get sends(){return sends},async request({method,params}){
 if(method==="eth_chainId")return opts.chain??B.CHAIN;
 if(method==="eth_accounts"||method==="eth_requestAccounts")return [opts.owner??B.OWNER];
 if(method==="eth_estimateGas")return opts.gas??"0x200000";
 if(method==="eth_gasPrice")return opts.price??"0x4e3b29200";
 if(method==="eth_getBalance")return opts.balance??"0x4563918244f40000";
 if(method==="eth_sendTransaction"){sends++;if(opts.error)throw opts.error;assert.equal(params[0].chainId,B.CHAIN);assert.equal(params[0].value,"0x0");assert.equal(params[0].from,B.OWNER);assert.equal(params[0].to,undefined);return h}
 if(method==="eth_getTransactionReceipt")return {transactionHash:h,from:B.OWNER,to:null,status:"0x1",contractAddress:ca};
 if(method==="eth_getTransactionByHash")return {hash:h,from:B.OWNER,to:null,value:"0x0",input:opts.input};
 if(method==="eth_getCode")return opts.runtime;
 if(method==="eth_call"){let sel=params[0].data.slice(2,10);if(["8da5cb5b","61d027b3"].includes(sel))return "0x"+B.OWNER.slice(2).padStart(64,"0");return "0x"+word(sel==="19d2392e"?15:sel==="ff2ad8e4"?2:0)}
 throw Error("Unexpected method "+method)
}}}
(async()=>{
 await B.metadata(fetcher);
 const a=await B.load("characters",fetcher),i=await B.load("items",fetcher);
 assert.equal(B.count("characters"),15);assert.equal(B.count("items"),4);
 assert.ok(B.data("characters",a).startsWith(a.creation));assert.ok(B.data("items",i).startsWith(i.creation));
 await assert.rejects(B.load("characters",async()=>({ok:true,arrayBuffer:async()=>Buffer.from("{}")})),/digest mismatch/);
 await assert.rejects(B.metadata(async()=>({ok:true,arrayBuffer:async()=>Buffer.from("altered")})),/metadata changed/);
 await assert.rejects(B.prepare(provider({chain:"0x7e4"}),"characters",fetcher),/Wrong network/);
 await assert.rejects(B.prepare(provider({owner:ca}),"characters",fetcher),/Wrong wallet/);
 await assert.rejects(B.prepare(provider({balance:"0x1"}),"characters",fetcher),/Insufficient/);
 await assert.rejects(B.prepare(provider({price:"0xffffffffffff"}),"characters",fetcher),/ceiling/);
 const p=provider(),s=storage(),r=await B.prepare(p,"characters",fetcher);
 assert.equal(p.sends,0);
 await assert.rejects(B.send(provider({chain:"0x7e4"}),r,s,fetcher),/Wrong network/);
 await assert.rejects(B.send(provider({price:"0x5e3b29200"}),r,s,fetcher),/changed/);
 await assert.rejects(B.send(p,{...r,tx:{...r.tx,data:"0x00"}},s,fetcher),/payload changed/);
 assert.equal(await B.send(p,r,s,fetcher),h);
 await assert.rejects(B.send(p,r,s,fetcher),/Existing attempt/);assert.equal(p.sends,1);
 const c=storage();await assert.rejects(B.send(provider({error:Object.assign(Error("cancelled"),{code:4001})}),r,c,fetcher),/cancelled/);assert.equal(B.journal(c,"characters"),null);
 const u=storage();await assert.rejects(B.send(provider({error:Error("unknown")}),r,u,fetcher),/Do not retry/);assert.equal(B.journal(u,"characters").status,"awaiting-wallet-or-unknown");
 const v=provider({input:r.tx.data,runtime:B.runtime(a)});assert.deepEqual(await B.verify(v,"characters",h,s,fetcher),{hash:h,address:ca});
 await assert.rejects(B.verify(provider({input:r.tx.data,runtime:"0x00"}),"characters",h,storage(),fetcher),/Runtime mismatch/);
 await assert.rejects(B.verify(provider({input:"0x00",runtime:B.runtime(a)}),"characters",h,storage(),fetcher),/does not match/);
 console.log("DEPLOYMENT_SAFETY_TESTS_OK: real bytecode and metadata, mock wallet and receipt; no live signing");
})().catch(e=>{console.error(e);process.exitCode=1});
