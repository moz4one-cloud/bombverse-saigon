"use strict";
const B=globalThis.BVReadOnly, by=id=>document.getElementById(id);
let busy=false, generation=0;
function message(s){by("status").textContent=s}
function display(s){for(const k of ["ronke","badge"]){const x=s[k];by(k+"-state").textContent=(x.open?"SALE OPEN":"SALE CLOSED")+" | minted "+x.minted+"/2 | owned "+x.owned}by("block").textContent="Snapshot "+s.block}
function render(){const j=B.journal(localStorage);by("journal").textContent=JSON.stringify(j,null,2);if(j.pending?.hash&&!by("hash").value)by("hash").value=j.pending.hash;by("verify").disabled=busy||!j.pending;by("refresh").disabled=busy}
async function run(fn){if(busy)return;busy=true;const n=generation;try{if(location.origin!=="https://moz4one-cloud.github.io"||location.pathname!=="/bombverse-saigon/mint-saigon-v1/")throw Error("Unexpected origin or path");render();const s=await fn();if(n!==generation)throw Error("Wallet changed. Refresh status.");display(s);message("Read-only verification complete. Signing remains paused.")}catch(e){message(String(e?.message||e))}finally{busy=false;try{render()}catch(e){message("Storage unavailable; leave all transactions paused.")}}}
const p=()=>window.ronin?.provider;
by("refresh").onclick=()=>run(()=>B.state(p()));
by("verify").onclick=()=>run(()=>B.verify(p(),localStorage,by("hash").value.trim()));
const provider=p();if(provider&&typeof provider.on==="function"){for(const event of ["accountsChanged","chainChanged","disconnect"]){provider.on(event,()=>{generation++;for(const k of ["ronke","badge"])by(k+"-state").textContent="Not verified";by("block").textContent="";message("Wallet changed. Refresh status.")})}}
try{render()}catch(e){message("Storage unavailable.")}
