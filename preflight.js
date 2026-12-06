"use strict";
// BOMBVERSE public Saigon preflight. No transaction or signing methods.
const EXPECTED_CHAIN=202601n;
const ADDRESS=/^0x[0-9a-fA-F]{40}$/;
const quantity=v=>{if(typeof v!=="string"||!/^0x[0-9a-fA-F]+$/.test(v))throw Error("Invalid wallet response");return BigInt(v)};
function ron(wei){const a=wei/10n**18n,b=(wei%10n**18n).toString().padStart(18,"0").replace(/0+$/,"");return a.toString()+(b?"."+b:"")}
async function checkWallet(p,request=true){
 if(!p||typeof p.request!=="function")throw Error("Open this HTTPS page inside Ronin Wallet's dApps browser.");
 const method=request?"eth_requestAccounts":"eth_accounts";
 const accounts=await p.request({method});
 if(!Array.isArray(accounts)||!ADDRESS.test(accounts[0]||""))throw Error("No authorized wallet account.");
 const address=accounts[0].toLowerCase();
 const chain=quantity(await p.request({method:"eth_chainId"}));
 if(chain!==EXPECTED_CHAIN)throw Error("Wrong network: "+chain.toString()+". Select Saigon Testnet (202601). No transactions enabled.");
 const balance=quantity(await p.request({method:"eth_getBalance",params:[address,"latest"]}));
 const chain2=quantity(await p.request({method:"eth_chainId"}));
 const accounts2=await p.request({method:"eth_accounts"});
 if(chain2!==EXPECTED_CHAIN||!Array.isArray(accounts2)||String(accounts2[0]).toLowerCase()!==address)throw Error("Wallet or network changed. Reconnect.");
 return {address,chain:chain.toString(),balance:ron(balance)};
}
async function requestSaigonSwitch(p){
 if(!p||typeof p.request!=="function")throw Error("Open this HTTPS page inside Ronin Wallet's dApps browser.");
 if(quantity(await p.request({method:"eth_chainId"}))!==EXPECTED_CHAIN){
  await p.request({method:"wallet_switchEthereumChain",params:[{chainId:"0x31769"}]});
 }
 if(quantity(await p.request({method:"eth_chainId"}))!==EXPECTED_CHAIN)throw Error("Saigon network not active.");
}
if(typeof module==="object"&&module.exports)module.exports={checkWallet,ron,requestSaigonSwitch};
if(typeof document!=="undefined"){
 const by=id=>document.getElementById(id);let generation=0,provider=null;
 const clear=message=>{generation++;by("status").textContent=message;by("address").textContent="—";by("network").textContent="—";by("balance").textContent="—"};
 const invalidate=()=>clear("Wallet or network changed. Connect again.");
 by("connect").addEventListener("click",async()=>{
  clear("Checking wallet…");const started=generation;by("connect").disabled=true;if(by("switch"))by("switch").disabled=true;
  try{
   if(location.protocol!=="https:")throw Error("HTTPS required.");
   const p=window.ronin?.provider;
   if(provider!==p&&p&&typeof p.on==="function"){
    p.on("accountsChanged",invalidate);p.on("chainChanged",invalidate);p.on("disconnect",invalidate);
   }
   provider=p;
   const result=await checkWallet(p);
   if(started!==generation)return;
   by("address").textContent=result.address;by("network").textContent="Saigon · "+result.chain;by("balance").textContent=result.balance+" test RON";
   by("status").textContent="Saigon wallet verified. No signing or deployment enabled.";
  }catch(e){if(started===generation)clear(e instanceof Error?e.message:String(e?.message||"Wallet request failed."))}
  finally{by("connect").disabled=false;if(by("switch"))by("switch").disabled=false}
 });
 if(by("switch"))by("switch").addEventListener("click",async()=>{
  by("switch").disabled=true;by("connect").disabled=true;clear("Requesting Saigon network switch…");
  try{
   if(location.protocol!=="https:")throw Error("HTTPS required.");
   await requestSaigonSwitch(window.ronin?.provider);
   clear("Saigon selected. Tap Connect & verify Saigon to check your wallet and balance.");
  }catch(e){clear(Number(e?.code)===4001?"Network switch cancelled. No transaction submitted.":"Automatic network switch unavailable. In Ronin Wallet, open Settings > Active Networks > Saigon Testnet, then reload and connect. No transaction submitted.")}
  finally{by("switch").disabled=false;by("connect").disabled=false}
 });
}
