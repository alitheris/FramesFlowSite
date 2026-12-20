import * as P from "../src/lib/plans.ts";
const q = P.quoteCredits(10,{clips:50,stock:10,anim2d:10,anim3d:30});
console.log("user example", q.raw, q.charged, q.lines.map(l=>l.key+":"+l.credits).join(" "), "hours", P.deliveryHours({clips:50,stock:10,anim2d:10,anim3d:30}));
for (const e of P.CREDIT_EXAMPLES){const x=P.quoteCredits(e.minutes,e.mix);console.log(e.id,x.raw,"->",x.charged,"h",P.deliveryHours(e.mix));}
let prev=0, bad=0; const rows=[];
for(let c=100;c<=4000;c+=100){const p=P.ultraPrice(c); if(p<=prev) bad++; prev=p; rows.push(c+":"+p+"("+(p/c).toFixed(3)+")");}
console.log(rows.join("  "));
console.log("non-monotonic:",bad);
console.log("fixed per-credit:",P.FIXED_PLANS.map(p=>p.name+" "+(p.priceUsd!/p.credits!).toFixed(4)).join(" | "));
