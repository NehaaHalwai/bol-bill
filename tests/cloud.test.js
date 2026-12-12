const fs=require("fs"),vm=require("vm"),path=require("path");let ok=0,n=0;
const t=(name,f)=>{n++;try{f();ok++;console.log("PASS",name)}catch(e){console.log("FAIL",name,e.message)}};
const rd=(f)=>fs.readFileSync(path.join(__dirname,"..","src",f),"utf8");
function env(fetchImpl){const store={};const c={window:{BB_SB:{url:"https://x.test",key:"k"}},localStorage:new Proxy(store,{get:(o,k)=>k=="removeItem"?(x)=>delete o[x]:o[k],set:(o,k,v)=>(o[k]=String(v),true)}),fetch:fetchImpl,location:{},setTimeout,clearTimeout,Date,JSON,console};
 vm.createContext(c);["numbers.js","deva.js","parser.js","cloud.js","khata.js"].forEach(f=>vm.runInContext(rd(f).replace(/^const (Cloud|K|KEY|FILES) /gm,"var $1 "),c));return c}
const sessJ={access_token:"a",refresh_token:"r",expires_in:3600,user:{id:"u1",email:"a@b.co"}};
t("storage key is per account",()=>{const c=env(async()=>({}));vm.runInContext('localStorage.bb_sess=JSON.stringify({uid:"u1",exp:Date.now()+9e6})',c);vm.runInContext("K.save({lang:'hg',shop:'S',bills:[]})",c);if(!c.localStorage["bolbill2:u1"])throw new Error("no per-user key")});
t("guest key unchanged without session",()=>{const c=env(async()=>({}));vm.runInContext("K.save({lang:'hg',shop:'S',bills:[]})",c);if(!c.localStorage.bolbill2)throw new Error("no guest key")});
t("dated payments survive reload (clean keeps pays)",()=>{const c=env(async()=>({}));const r=vm.runInContext("K.clean({bills:[{no:1,name:'R',total:100,paid:50,pays:[{a:50,ts:123}]}]})",c);if(!r.bills[0].pays||r.bills[0].pays[0].ts!==123)throw new Error("pays lost")});
t("profile fields kept by clean",()=>{const c=env(async()=>({}));const r=vm.runInContext("K.clean({shop:'S',upi:'a@upi',trade:'Plumber',bills:[]})",c);if(r.upi!=="a@upi"||r.trade!=="Plumber")throw new Error("lost")});
(async()=>{
 let c=env(async()=>({ok:true,text:async()=>JSON.stringify({user:{id:"u1"}})}));
 try{await vm.runInContext("Cloud.signUp('a@b.co','12345678')",c);n++;console.log("FAIL signUp without session must fail")}catch(e){n++;ok++;console.log("PASS signUp without session is rejected with a clear message")}
 let calls=[];c=env(async(u,o)=>{calls.push([u,o]);return{ok:true,text:async()=>JSON.stringify(sessJ)}});
 await vm.runInContext("Cloud.signUp('a@b.co','12345678')",c);
 t("signUp stores session",()=>{if(vm.runInContext("Cloud.uid()",c)!=="u1")throw new Error("uid")});
 vm.runInContext("Cloud.push({bills:[]})",c);await vm.runInContext("Cloud.flush()",c);
 t("push upserts into khata_backup with user token",()=>{const k=calls.find(x=>x[0].includes("khata_backup"));if(!k||k[1].headers.Authorization!=="Bearer a"||!/merge-duplicates/.test(k[1].headers.Prefer))throw new Error("bad push")});
 t("signOut keeps local data",()=>{vm.runInContext("localStorage['bolbill2:u1']='{}'",c);vm.runInContext("Cloud.signOut()",c);if(c.localStorage["bolbill2:u1"]===undefined)throw new Error("deleted")});
 console.log(`\n${ok}/${n} passed`);process.exit(ok==n?0:1)})();
