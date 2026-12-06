"use strict";
const B=globalThis.BVMint,by=id=>document.getElementById(id);
let snapshot=null,review=null,busy=false,generation=0;
const provider=()=>window.ronin?.provider;
const text=(id,s)=>by(id).textContent=s;
const fee=v=>{const s=BigInt(v).toString().padStart(19,"0");return s.slice(0,-18)+"."+s.slice(-18).replace(/0+$/,"").padEnd(1,"0")};
const labels={open:"Open zero-price test sale",mint:"Mint one test NFT",close:"Close test sale"};
function guard(){if(location.protocol!=="https:"||location.origin!=="https://moz4one-cloud.github.io")throw Error("Use approved HTTPS origin.");}
function pending(){return B.journal(localStorage).pending}
function invalidate(){generation++;snapshot=null;review=null;by("confirm").checked=false;text("review","No transaction prepared.");text("status","Wallet or network changed. Refresh status.");render()}
function render(){try{const j=B.journal(localStorage);text("journal",JSON.stringify(j,null,2));if(j.pending?.hash&&!by("hash").value)by("hash").value=j.pending.hash;
by("verify").disabled=busy||!j.pending;by("refresh").disabled=busy;
for(const k of ["ronke","badge"]){const x=snapshot?.[k];text(k+"-state",x?(x.open?"SALE OPEN":"SALE CLOSED")+" | owned "+x.owned+" | minted "+x.minted+"/2":"Not verified");
for(const a of ["open","mint","close"]){const btn=by(k+"-"+a);btn.disabled=busy||!!j.pending||!snapshot||!!j.done[k+":"+a]||!B.allowed(snapshot,k,a,j);}
}by("approve").disabled=busy||!review||!!j.pending||!by("confirm").checked;
}catch(e){for(const el of document.querySelectorAll("button"))el.disabled=true;text("status","Storage unavailable. Do not sign or retry.");}}
async function task(fn){if(busy)return;busy=true;render();try{guard();await fn()}catch(e){text("status",String(e?.message||e))}finally{busy=false;render()}}
function clearReview(){review=null;by("confirm").checked=false;text("review","No transaction prepared.")}
by("refresh").onclick=()=>task(async()=>{clearReview();const n=generation;text("status","Checking both contracts and live ownership…");const s=await B.state(provider(),true);if(n!==generation)throw Error("Wallet changed. Refresh.");snapshot=s;text("status","Live Saigon state verified. Signing remains on security review hold.");});
for(const k of ["ronke","badge"])for(const a of ["open","mint","close"]){by(k+"-"+a).onclick=()=>task(async()=>{clearReview();const n=generation;text("status","Preparing "+B.C[k].label+" — "+labels[a]+"…");const r=await B.prepare(provider(),k,a,localStorage);if(n!==generation)throw Error("Wallet changed. Refresh.");review=r;text("review",JSON.stringify({network:"Saigon 202601 only",collection:B.C[k].label,action:labels[a],contract:r.tx.to,wallet:r.tx.from,value:"0 test RON",maximumEstimatedGasFee:fee(r.fee)+" test RON",calldata:r.tx.data},null,2));text("status","Review the exact action and fee. If wallet shows a security warning, cancel and report.");});}
by("confirm").onchange=render;
by("approve").onclick=()=>task(async()=>{if(!review||!by("confirm").checked)throw Error("Review and confirm first.");const r=review;clearReview();text("status","Requesting wallet approval. Do not repeat if result is uncertain.");const h=await B.send(provider(),r,localStorage);by("hash").value=h;text("status","Submitted. Verify receipt before any further action.");snapshot=null;});
by("verify").onclick=()=>task(async()=>{clearReview();text("status","Verifying transaction receipt, input and live NFT ownership…");snapshot=await B.verify(provider(),localStorage,by("hash").value.trim());text("status","Receipt verified by wallet RPC. Signing remains on security review hold.");by("hash").value="";});
const p=provider();if(p&&typeof p.on==="function"){p.on("accountsChanged",invalidate);p.on("chainChanged",invalidate);p.on("disconnect",invalidate)}render();
