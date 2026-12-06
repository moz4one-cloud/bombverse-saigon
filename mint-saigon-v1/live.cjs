"use strict";
const assert=require("node:assert/strict"), B=require("./core.js");
if(!globalThis.crypto)globalThis.crypto=require("node:crypto").webcrypto;
const rpc="https://saigon-testnet.roninchain.com/rpc";
const methods=new Set(["eth_chainId","eth_blockNumber","eth_getCode","eth_call","eth_estimateGas","eth_getGasPrice","eth_gasPrice","eth_getBalance"]);
const p={request:async({method,params=[]})=>{if(method==="eth_accounts"||method==="eth_requestAccounts")return [B.OWNER];assert.ok(methods.has(method),"Forbidden method "+method);const r=await fetch(rpc,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})});if(!r.ok)throw Error("HTTP "+r.status);const b=await r.json();if(b.error)throw Error(JSON.stringify(b.error));return b.result}};
const s={getItem:()=>null};
(async()=>{const state=await B.state(p);console.log("LIVE_SNAPSHOT",JSON.stringify(state));assert.equal(state.ronke.open,false);assert.equal(state.badge.open,false);assert.equal(state.ronke.owned,0);assert.equal(state.badge.owned,0);await B.metadata();for(const k of ["ronke","badge"]){const r=await B.prepare(p,k,"open",s);console.log("LIVE_OPEN_ESTIMATE",k,r.fee,"wei");assert.equal(r.tx.value,"0x0");assert.equal(r.tx.data,B.calldata(k,"open"));await assert.rejects(p.request({method:"eth_call",params:[{from:B.OWNER,to:B.C[k].address,data:B.calldata(k,"mint"),value:"0x0"},"latest"]}),/revert|0x/i)}console.log("LIVE_MINT_PREFLIGHT_OK; no signing, simulated account selection only")})().catch(e=>{console.error(e);process.exitCode=1});
