"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
(async()=>{
 const source=fs.readFileSync(path.join(__dirname,"core.js"),"utf8"),sandbox={};
 vm.createContext(sandbox);vm.runInContext(source,sandbox);
 const B=sandbox.BVMint;assert.ok(Object.isFrozen(B));
 let calls=0;const p={request(){calls++;throw Error("unexpected RPC")}};
 for(const k of ["ronke","badge"])for(const a of ["open","mint","close"]){
  assert.equal(B.allowed({},k,a),false);
  await assert.rejects(B.prepare(p,k,a,{}),/Security review hold/);
  await assert.rejects(B.send(p,{k,a},{}),/Security review hold/);
 }
 assert.equal(calls,0);assert.equal(typeof B.verify,"function");assert.equal(typeof B.state,"function");
 assert.ok(fs.readFileSync(path.join(__dirname,"index.html"),"utf8").includes("Signing paused"));
 console.log("BROWSER_SECURITY_HOLD_OK six actions blocked; zero RPC requests; read-only methods retained");
})().catch(e=>{console.error(e);process.exitCode=1});
