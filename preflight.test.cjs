"use strict";
const assert=require("node:assert/strict");
const {checkWallet,ron}=require("./preflight.js");
const a="0x"+"1".repeat(40),b="0x"+"2".repeat(40);
function fake({chain="0x31769",balance="0x4563918244f40000",changed=false}={}){return {request:async({method})=>{if(method==="eth_requestAccounts")return [a];if(method==="eth_accounts")return [changed?b:a];if(method==="eth_chainId")return chain;if(method==="eth_getBalance")return balance;throw Error("Unexpected method "+method)}}}
(async()=>{assert.deepEqual(await checkWallet(fake()),{address:a,chain:"202601",balance:"5"});await assert.rejects(checkWallet(fake({chain:"0x7e4"})),/Wrong network/);await assert.rejects(checkWallet(fake({changed:true})),/changed/);await assert.rejects(checkWallet(fake({balance:"invalid"})),/Invalid/);await assert.rejects(checkWallet(null),/Ronin Wallet/);assert.equal(ron(1n),"0.000000000000000001");console.log("6 preflight assertions passed");})().catch(e=>{console.error(e);process.exit(1)});
