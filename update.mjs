import fs from 'node:fs';
import assert from 'node:assert/strict';
const file=new URL('./site/data.js',import.meta.url);
const rows=JSON.parse(fs.readFileSync(file,'utf8').trim().slice(13,-1));
const now=new Date(Date.now()+28800000).toISOString(),today=now.slice(0,10);
async function prices(code){
 const url=`https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/CN_MarketData.getKLineData?symbol=sh${code}&scale=240&ma=no&datalen=320`;
 for(let i=0;i<3;i++)try{
 const res=await fetch(url,{signal:AbortSignal.timeout(20000),headers:{Referer:'https://finance.sina.com.cn/'}});
 assert(res.ok);const data=await res.json();assert(data.length>=270);
 const m=new Map(data.map(x=>[x.day,Number(x.close)]));assert(m.size===data.length);return m;
 }catch(e){if(i===2)throw e;await new Promise(r=>setTimeout(r,3000))}
}
const [a,b]=await Promise.all(['000300','000012'].map(prices));
const last=rows.at(-1)[0];assert(a.has(last)&&b.has(last),'行情与历史无重叠');
for(const [date,x,y] of rows.slice(-5))assert(Math.abs(a.get(date)-x)<0.01&&Math.abs(b.get(date)-y)<0.01,'历史行情不匹配');
const dates=[...new Set([...a.keys(),...b.keys()])].sort();
assert(dates.at(-1)>=last);
for(const d of dates){if(d<=last||d>today||(d===today&&now.slice(11,16)<'16:00'))continue;
 assert(/^\d{4}-\d\d-\d\d$/.test(d)&&[a.get(d),b.get(d)].every(x=>Number.isFinite(x)&&x>0),'两条日线未同步 '+d);
 rows.push([d,a.get(d),b.get(d)]);
}
console.log(last,'=>',rows.at(-1),rows.length);
if(rows.at(-1)[0]!==last){const tmp=new URL('./site/data.js.tmp',import.meta.url);fs.writeFileSync(tmp,'const quotes='+JSON.stringify(rows)+';\n');fs.renameSync(tmp,file)}
