const fs=require("fs"),vm=require("vm"),path=require("path");let ok=0,n=0;
const t=(name,f)=>{n++;try{f();ok++;console.log("PASS",name)}catch(e){console.log("FAIL",name,e.message)}};
const rd=(f)=>fs.readFileSync(path.join(__dirname,"..","src",f),"utf8");
function env(fetchImpl, filesystem){const store={};const c={window:{BB_SB:{url:"https://x.test",key:"placeholder-anon-key"}},localStorage:new Proxy(store,{get:(o,k)=>k=="removeItem"?(x)=>delete o[x]:o[k],set:(o,k,v)=>(o[k]=String(v),true)}),fetch:fetchImpl,location:{},URLSearchParams,setTimeout,clearTimeout,Date,JSON,console,_listeners:{},addEventListener:(name,fn)=>{c._listeners[name]=fn}};
 if(filesystem)c.Capacitor={Plugins:{Filesystem:filesystem}};
 vm.createContext(c);["numbers.js","deva.js","parser.js","cloud.js","khata.js"].forEach(f=>vm.runInContext(rd(f).replace(/^const (Cloud|K|KEY|FILES) /gm,"var $1 ").replace(/^let queue =/m,"var queue ="),c));return c}
function appEnv(data){const c=env(async()=>({ok:true,text:async()=>"[]"}));const root={innerHTML:""};c.document={getElementById:()=>root};c.scrollTo=()=>{};c.alert=()=>{c.alerts=(c.alerts||0)+1};c.localStorage["bb_sess"]=JSON.stringify({uid:"u1",exp:Date.now()+9e6});c.localStorage["bolbill2:u1"]=JSON.stringify(data);vm.runInContext(rd("stats.js"),c);vm.runInContext(rd("upi.js"),c);vm.runInContext(rd("i18n.js"),c);vm.runInContext(rd("diag.js"),c);vm.runInContext(rd("app.js"),c);return{c,root}}
const sessJ={access_token:"a",refresh_token:"r",expires_in:3600,user:{id:"u1",email:"a@b.co"}};
t("storage key is per account",()=>{const c=env(async()=>({}));vm.runInContext('localStorage.bb_sess=JSON.stringify({uid:"u1",exp:Date.now()+9e6})',c);vm.runInContext("K.save({lang:'hg',shop:'S',bills:[]})",c);if(!c.localStorage["bolbill2:u1"])throw new Error("no per-user key")});
t("guest key unchanged without session",()=>{const c=env(async()=>({}));vm.runInContext("K.save({lang:'hg',shop:'S',bills:[]})",c);if(!c.localStorage.bolbill2)throw new Error("no guest key")});
t("dated payments survive reload (clean keeps pays)",()=>{const c=env(async()=>({}));const r=vm.runInContext("K.clean({bills:[{no:1,name:'R',total:100,paid:50,pays:[{a:50,ts:123}]}]})",c);if(!r.bills[0].pays||r.bills[0].pays[0].ts!==123)throw new Error("pays lost")});
t("profile fields kept by clean",()=>{const c=env(async()=>({}));const r=vm.runInContext("K.clean({shop:'S',upi:'a@upi',trade:'Plumber',bills:[]})",c);if(r.upi!=="a@upi"||r.trade!=="Plumber")throw new Error("lost")});
t("account switching keeps local records separate",()=>{const c=env(async()=>({}));vm.runInContext("localStorage.bb_sess=JSON.stringify({uid:'u1'});K.save({lang:'hg',shop:'A',bills:[]});localStorage.bb_sess=JSON.stringify({uid:'u2'});K.save({lang:'hg',shop:'B',bills:[]})",c);if(JSON.parse(c.localStorage["bolbill2:u1"]).shop!=="A"||JSON.parse(c.localStorage["bolbill2:u2"]).shop!=="B")throw new Error("account data crossed")});
const xssName="&#39;);alert(1)//", xssText="&#60;img src=x onerror=alert(2)&#62;";
t("user data is escaped across views and inline handlers",()=>{
 const{c,root}=appEnv({lang:"hg",shop:xssText,bills:[{no:1,name:xssName,job:xssText,total:500,paid:0,ts:1,date:xssText,items:[{n:xssText,a:500}]}]});
 const assertEscaped=()=>{if(root.innerHTML.includes(xssName)||root.innerHTML.includes(xssText))throw new Error("unescaped user data")};
 const decode=(s)=>s.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&"), originalGo=c.go;
 let m=root.innerHTML.match(/onclick="(go\('cust',\{name:.*?\}\))"/);assertEscaped();if(!m)throw new Error("home customer handler missing");let got;c.go=(...args)=>{got=args};vm.runInContext(decode(m[1]),c);c.go=originalGo;if(c.alerts||!got||got[1].name!==xssName)throw new Error("home handler ran injected code");
 vm.runInContext("go('khata')",c);assertEscaped();m=root.innerHTML.match(/onclick="(go\('cust',\{name:.*?\}\))"/);if(!m)throw new Error("khata customer handler missing");got=null;c.go=(...args)=>{got=args};vm.runInContext(decode(m[1]),c);c.go=originalGo;if(c.alerts||!got||got[1].name!==xssName)throw new Error("khata handler ran injected code");
 vm.runInContext("go('cust',{name:D.bills[0].name})",c);assertEscaped();m=root.innerHTML.match(/onclick="(remind\(.*?\))"/);if(!m)throw new Error("customer action missing");let action;c.remind=(n)=>{action=n};vm.runInContext(decode(m[1]),c);if(c.alerts||action!==xssName)throw new Error("customer action ran injected code");
 vm.runInContext("go('bill',{b:D.bills[0]})",c);assertEscaped();vm.runInContext("go('confirm',{p:{name:'&#39;);alert(1)//',job:'&#60;img src=x onerror=alert(2)&#62;',items:[{n:'&#60;img src=x onerror=alert(2)&#62;',a:500}],total:500,paid:0,gst:0},ask:0,raw:'&#60;img src=x onerror=alert(2)&#62;'})",c);assertEscaped();
 vm.runInContext("go('quick')",c);vm.runInContext("S.qk.name='&#39;);alert(1)//';draw()",c);assertEscaped();if(c.alerts)throw new Error("rendered user value executed")
});
(async()=>{
 const writes=[],fsApi={readFile:async()=>{throw new Error("missing")},writeFile:async(x)=>writes.push(x)},bc=env(async()=>({ok:true,text:async()=>"[]"}),fsApi);
 await vm.runInContext("queue",bc);
 vm.runInContext("localStorage.bb_sess=JSON.stringify({uid:'u1'});K.save({lang:'hg',shop:'Account A',bills:[]});localStorage.bb_sess=JSON.stringify({uid:'u2'})",bc);
 await vm.runInContext("queue",bc);
 t("queued Android backup keeps the account and payload from save time",()=>{if(!writes.length||writes[0].path!=="khata-u1.json"||JSON.parse(writes[0].data).shop!=="Account A")throw new Error("queued backup changed account")});
 let pushAttempts=0;const uploaded=[],oc=env(async(url,o)=>{if(url.includes("grant_type=password"))return{ok:true,text:async()=>JSON.stringify(sessJ)};pushAttempts++;uploaded.push(JSON.parse(o.body).data);if(pushAttempts===1)throw new Error("offline");return{ok:true,text:async()=>"[]"}});
 await vm.runInContext("Cloud.signIn('a@b.co','12345678')",oc);vm.runInContext("K.save({lang:'hg',shop:'Local copy',bills:[]})",oc);await vm.runInContext("Cloud.flush()",oc);
 t("failed cloud sync retains the local copy and reports offline",()=>{if(vm.runInContext("Cloud.state",oc)!=="offline"||JSON.parse(oc.localStorage["bolbill2:u1"]).shop!=="Local copy")throw new Error("local data/offline state missing")});
 await oc._listeners.online();
 t("online event retries the latest local backup",()=>{if(pushAttempts!==2||vm.runInContext("Cloud.state",oc)!=="ok"||uploaded[1].shop!=="Local copy")throw new Error("retry did not complete latest payload")});
 const sess2={...sessJ,user:{id:"u2",email:"b@b.co"}},switchCalls=[];let auths=0;const sc=env(async(url,o)=>{if(url.includes("grant_type=password"))return{ok:true,text:async()=>JSON.stringify(++auths===1?sessJ:sess2)};switchCalls.push([url,o]);return{ok:true,text:async()=>"[]"}});
 await vm.runInContext("Cloud.signIn('a@b.co','12345678')",sc);vm.runInContext("Cloud.push({owner:'A'})",sc);await vm.runInContext("Cloud.signIn('b@b.co','12345678')",sc);await vm.runInContext("Cloud.flush()",sc);
 t("account change discards the previous account's pending cloud payload",()=>{if(switchCalls.some(([url])=>url.includes("khata_backup")))throw new Error("old account payload was sent")});
 let releaseFirst,startedFirst;const firstStarted=new Promise(resolve=>startedFirst=resolve),raceBodies=[];const rc=env(async(url,o)=>{if(url.includes("grant_type=password"))return{ok:true,text:async()=>JSON.stringify(sessJ)};raceBodies.push(JSON.parse(o.body));if(raceBodies.length===1){startedFirst();await new Promise(resolve=>releaseFirst=resolve)}return{ok:true,text:async()=>"[]"}});
 await vm.runInContext("Cloud.signIn('a@b.co','12345678')",rc);vm.runInContext("Cloud.push({revision:1})",rc);const inFlight=vm.runInContext("Cloud.flush()",rc);await firstStarted;vm.runInContext("Cloud.push({revision:2})",rc);releaseFirst();await inFlight;await vm.runInContext("Cloud.flush()",rc);
 t("save during an in-flight sync remains queued for the next upload",()=>{if(raceBodies.length!==2||raceBodies[1].data.revision!==2)throw new Error("newer save was lost")});
 let releaseRefresh,startRefresh;const refreshStarted=new Promise(resolve=>startRefresh=resolve),profileCalls=[];const rfc=env(async(url)=>{if(url.includes("grant_type=refresh_token")){startRefresh();return await new Promise(resolve=>releaseRefresh=resolve)}if(url.includes("grant_type=password"))return{ok:true,text:async()=>JSON.stringify(sess2)};profileCalls.push(url);return{ok:true,text:async()=>"[]"}});
 rfc.localStorage.bb_sess=JSON.stringify({uid:"u1",email:"a@b.co",access:"old",refresh:"old",exp:Date.now()-1});const oldRead=vm.runInContext("Cloud.getProfile().catch(e=>e.message)",rfc);await refreshStarted;await vm.runInContext("Cloud.signIn('b@b.co','12345678')",rfc);releaseRefresh({ok:true,text:async()=>JSON.stringify(sessJ)});const refreshError=await oldRead;
 t("slow token refresh cannot restore the previous account session",()=>{if(vm.runInContext("Cloud.uid()",rfc)!=="u2"||profileCalls.length||!String(refreshError).includes("Account changed"))throw new Error("account session/request crossed")});
 let c=env(async()=>({ok:true,text:async()=>JSON.stringify({user:{id:"u1"}})}));
 try{await vm.runInContext("Cloud.signUp('a@b.co','12345678')",c);n++;console.log("FAIL signUp without session must fail")}catch(e){n++;ok++;console.log("PASS signUp without session is rejected with a clear message")}
 let calls=[];c=env(async(u,o)=>{calls.push([u,o]);return{ok:true,text:async()=>JSON.stringify(sessJ)}});
 await vm.runInContext("Cloud.signUp('a@b.co','12345678')",c);
 t("signUp stores session",()=>{if(vm.runInContext("Cloud.uid()",c)!=="u1")throw new Error("uid")});
 await vm.runInContext("Cloud.saveProfile({id:'u2',owner_name:'A'})",c);
 t("profile payload cannot override the signed-in account id",()=>{const p=calls.find(x=>x[0].includes("/profiles"));if(!p||JSON.parse(p[1].body).id!=="u1")throw new Error("profile id was caller-controlled")});
 vm.runInContext("Cloud.push({bills:[]})",c);await vm.runInContext("Cloud.flush()",c);
 t("push upserts into khata_backup with user token",()=>{const k=calls.find(x=>x[0].includes("khata_backup"));if(!k||k[1].headers.Authorization!=="Bearer a"||!/merge-duplicates/.test(k[1].headers.Prefer))throw new Error("bad push")});
 t("signOut keeps local data",()=>{vm.runInContext("localStorage['bolbill2:u1']='{}'",c);vm.runInContext("Cloud.signOut()",c);if(c.localStorage["bolbill2:u1"]===undefined)throw new Error("deleted")});
 console.log(`\n${ok}/${n} passed`);process.exit(ok==n?0:1)})();
