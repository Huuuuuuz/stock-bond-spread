const $=id=>document.getElementById(id),fmt=v=>(v>0?'+':'')+v.toFixed(2),blue='#146bcd';
const data=quotes.map(([date,x,y],i)=>{
 if(i<20)return null;
 const stock=100*(x/quotes[i-20][1]-1),bond=100*(y/quotes[i-20][2]-1);
 return {date,x,stock,bond,s:stock-bond};
}).slice(20);
data.forEach((r,i)=>{if(i>=249){let rank=1;for(let j=i-249;j<i;j++)rank+=data[j].s<r.s?1:data[j].s===r.s?.5:0;r.p=rank*.4}});
const last=data.at(-1),delta=last.s-data.at(-2).s;
$('date').textContent='收盘数据 · '+last.date;
$('cards').innerHTML=[['20日股债差',fmt(last.s),'个百分点','较前日 '+fmt(delta)+' 个百分点'],['250日分位',last.p.toFixed(1)+'%','','<div id="band"><span id="marker" style="left:'+last.p+'%"></span></div>'],['沪深300 · 20日涨幅',fmt(last.stock)+'%','','000300.SH'],['上证国债 · 20日涨幅',fmt(last.bond)+'%','','000012.SH']].map(([label,v,u,n],i)=>`<div><small>${label}</small><b style="color:${i?'inherit':blue}">${v}<i>${u}</i></b><small>${n}</small></div>`).join('');
let mode=0,range=2,rows,point,X,Y,field,W,L,R;
const plot=$('plot'),tip=$('tip');
function hide(){tip.hidden=true;$('axis').innerHTML=''}
function draw(){
 hide();field=mode?'p':'s';const start=new Date(last.date);start.setUTCMonth(start.getUTCMonth()-[3,6,12,36,60,2400][range]);
 rows=data.filter(r=>r.date>=start.toISOString().slice(0,10)&&r[field]!=null);point=rows.length-1;
 const compare=$('compare').checked;W=plot.clientWidth;L=42;R=W-(compare?48:9);const T=17,B=plot.clientHeight-34;
 const values=rows.map(r=>r[field]),prices=rows.map(r=>r.x),lo=Math.floor(Math.min(...prices)/100)*100,hi=Math.ceil(Math.max(...prices)/100)*100;
 const step=mode?20:Math.max(1,Math.ceil((Math.max(0,...values)-Math.min(0,...values))/5));
 const min=mode?0:Math.floor(Math.min(0,...values)/step)*step,max=mode?100:Math.ceil(Math.max(0,...values)/step)*step;
 X=i=>L+(R-L)*i/(rows.length-1);Y=v=>B-(B-T)*(v-min)/(max-min||1);const Z=v=>B-(B-T)*(v-lo)/(hi-lo||1);
 let svg='';function line(x,y,x2,y2,c,d=''){svg+=`<path d="M${x} ${y}L${x2} ${y2}" stroke="${c}" stroke-dasharray="${d}"/>`}
 function text(x,y,s,a='middle'){svg+=`<text x="${x}" y="${y}" text-anchor="${a}">${s}</text>`}
 if(mode)for(const [v,c] of [[100,'#fff1e8'],[10,'#e1f6ef']]){svg+=`<rect x="${L}" y="${Y(v)}" width="${R-L}" height="${Y(0)-Y(10)}" fill="${c}"/>`;line(L,Y(v===100?90:10),R,Y(v===100?90:10),'#8f9ea9','4 4')}
 for(let v=min;v<=max;v+=step){const y=Y(v);line(L,y,R,y,v===0?'#99aec3':'#e5eaf0');text(L-7,y+4,v+(mode?'%':''),'end');if(compare)text(R+7,y+4,Math.round(lo+(hi-lo)*(v-min)/(max-min||1)),'start')}
 const ticks=Math.max(2,Math.floor((R-L)/100));for(let j=0;j<=ticks;j++){let i=Math.round((rows.length-1)*j/ticks);text(X(i),B+24,rows[i].date.slice(0,7))}
 function curve(a,f,color,width){const path=a.map((v,i)=>`${i?'L':'M'}${X(i).toFixed(2)} ${f(v).toFixed(2)}`).join('');svg+=`<path d="${path}" fill="none" stroke="${color}" stroke-linejoin="round" stroke-width="${width}"/>`}
 if(compare)curve(prices,Z,'#98a5b4',1.6);curve(values,Y,blue,rows.length>600?1.2:2.1);
 $('chart').innerHTML=svg;$('key').innerHTML=`<span style="color:${blue}">━ ${mode?'股债差分位（%）':'股债差（百分点）'}</span>`;
 $('period').textContent=`${rows[0].date} 至 ${last.date} · ${rows.length} 个交易日`;
}
function show(i){point=Math.max(0,Math.min(rows.length-1,i));const r=rows[point],x=X(point);$('axis').innerHTML=`<path d="M${x} 12V${plot.clientHeight-34}" stroke="#627389" stroke-dasharray="3 3"/><circle cx="${x}" cy="${Y(r[field])}" r="5" fill="${blue}" stroke="white" stroke-width="2"/>`;
 tip.innerHTML=`${r.date}<br>股债差　${fmt(r.s)} 个百分点<br>分位　${r.p==null?'预热中':r.p.toFixed(1)+'%'}<br>沪深300　${r.x.toFixed(2)}<br>股票涨幅　${fmt(r.stock)}%<br>国债涨幅　${fmt(r.bond)}%`;tip.hidden=false;tip.style.left=Math.max(0,x+tip.offsetWidth+15<W?x+12:x-tip.offsetWidth-12)+'px'}
plot.onpointerdown=plot.onpointermove=e=>show(Math.round((e.clientX-plot.getBoundingClientRect().left-L)/(R-L)*(rows.length-1)));
plot.onpointerleave=e=>{if(e.pointerType==='mouse')hide()};plot.onblur=hide;plot.onkeydown=e=>{if(e.key==='Escape')hide();if(['ArrowLeft','ArrowRight'].includes(e.key))show(point+(e.key==='ArrowLeft'?-1:1))};
for(const id of ['modes','ranges'])Array.from($(id).children).forEach((btn,i)=>btn.onclick=()=>{$(id).querySelector('.on').classList.remove('on');btn.classList.add('on');if(id==='modes')mode=i;else range=i;draw()});
$('compare').onchange=draw;window.onresize=draw;
$('download').onclick=()=>{const csv=['日期,沪深300收盘,沪深300涨幅(%),国债涨幅(%),股债差(百分点),分位(%)',...rows.map(r=>[r.date,r.x,r.stock.toFixed(5),r.bond.toFixed(5),r.s.toFixed(5),r.p?.toFixed(1)].join(','))].join('\r\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv'}));a.download=`股债差-${last.date}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
draw();
