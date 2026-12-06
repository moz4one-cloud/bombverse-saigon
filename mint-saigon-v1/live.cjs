"use strict";
const assert=require("node:assert/strict"), B=require("./core.js");
if(!globalThis.crypto)globalThis.crypto=require("node:crypto").webcrypto;
const rpc="https://saigon-testnet.roninchain.com/rpc";
const methods=new Set(["eth_chainId","eth_blockNumber","eth_getCode","eth_call","eth_estimateGas","eth_getGasPrice","eth_gasPrice","eth_getBalance"]);
const p={request:async({method,params=[]})=>{if(method==="eth_accounts"||method==="eth_requestAccounts")return [B.OWNER];assert.ok(methods.has(method),"Forbidden method "+method);for(let attempt=0;attempt<4;attempt++){const r=await fetch(rpc,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})});if(!r.ok)throw Error("HTTP "+r.status);const b=await r.json();if(b.error){if(b.error.code===-32001&&/block not found/i.test(b.error.message||"")&&attempt<3){console.log("RPC_BLOCK_RETRY",method,attempt+1);await new Promise(resolve=>setTimeout(resolve,1000*2**attempt));continue;}throw Error(JSON.stringify(b.error));}return b.result}throw Error("Read-only RPC retry exhausted")}};
const s={getItem:()=>null};
(async()=>{
 const state=await B.state(p);console.log("LIVE_SNAPSHOT",JSON.stringify(state));
 await B.metadata();
 assert.equal(state.ronke.price,"0");assert.equal(state.badge.price,"0");
 assert.ok(!(state.ronke.open&&state.badge.open),"Both test sales open");
 for(const k of ["ronke","badge"]){
  const x=state[k];
  if(x.open){
   const r=await B.prepare(p,k,"close",s);
   assert.equal(r.tx.value,"0x0");assert.equal(r.tx.data,B.calldata(k,"close"));
   console.log("READONLY_CLOSE_ESTIMATE",k,r.fee,"wei; no transaction");
  }else{
   await assert.rejects(p.request({method:"eth_call",params:[{from:B.OWNER,to:B.C[k].address,data:B.calldata(k,"mint"),value:"0x0"},"latest"]}),/revert|0x/i);
   console.log("CLOSED_SALE_MINT_REJECTED",k);
  }
 }
 console.log("LIVE_MINT_PREFLIGHT_OK; state-aware read-only checks");
})().catch(e=>{console.error(e);process.exitCode=1});
