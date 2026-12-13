// node tests/eval.js  -> accuracy of bill extraction on realistic off-script sentences
const fs=require("fs"),vm=require("vm"),path=require("path"),c={};vm.createContext(c);
["numbers","deva","parser"].forEach(f=>vm.runInContext(fs.readFileSync(path.join(__dirname,"..","src",f+".js"),"utf8"),c));
const cases=JSON.parse(fs.readFileSync(path.join(__dirname,"eval-sentences.json"),"utf8")),Stock=require("../src/stock.js");let ok=0;
for(const k of cases){c.t=k.t;let p;try{p=k.type==="stock"?Stock.parseCommand(vm.runInContext("deva(t)",c),[{id:"laptop",name:"laptop",unit:"piece",low:0}]):vm.runInContext("parse(deva(t))",c)}catch(e){p={}}
 const bad=[];
 if(k.intent&&p.intent!==k.intent)bad.push(`intent ${p.intent} (want ${k.intent})`);
 if(k.qty!=null&&p.qty!==k.qty)bad.push(`qty ${p.qty} (want ${k.qty})`);
 if(k.rate!=null&&p.rate!==k.rate)bad.push(`rate ${p.rate} (want ${k.rate})`);
 if(k.item&&p.itemName!==k.item)bad.push(`item ${p.itemName} (want ${k.item})`);
 if(k.customer&&p.customer!==k.customer)bad.push(`customer ${p.customer} (want ${k.customer})`);
 if(k.missing&&k.missing.some(field=>!(p.missing||[]).includes(field)))bad.push(`missing ${JSON.stringify(p.missing)} (want ${k.missing})`);
 if(k.name&&!String(p.name||"").toLowerCase().includes(k.name.toLowerCase()))bad.push(`name ${p.name}`);
 if(k.total!=null&&p.total!==k.total)bad.push(`total ${p.total} (want ${k.total})`);
 if(k.paid!=null&&(p.paid||0)!==k.paid)bad.push(`paid ${p.paid} (want ${k.paid})`);
 if(!bad.length)ok++;else console.log("FAIL |",k.t.slice(0,60),"|",bad.join("; "));}
console.log(`\nACCURACY ${ok}/${cases.length} = ${Math.round(100*ok/cases.length)}%`);
