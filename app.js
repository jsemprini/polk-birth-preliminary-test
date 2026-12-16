'use strict';
const $=id=>document.getElementById(id), num=n=>n.toLocaleString('en-US'), pages=['Overview','ZIP map','Trends','Tables','Report'];
const info={
 Late:['Late or no prenatal care','First visit at 28 weeks or later, or no care. Includes multiple births.',[2,3,4,6],'The largest numbers of births with late or no care were in 50315, 50317, 50310 and 50314. Review appointment availability alongside local rates.'],
 Smoking:['First-trimester smoking','Any reported cigarette use during the first trimester. Includes multiple births.',[2,4,6,9],'Countywide, WIC participation was recorded for 853 of 1,700 births involving first-trimester cigarette smoking with known WIC status (50.2%). Offer a voluntary connection to a quit coach at WIC and prenatal visits.'],
 PTB:['Preterm birth','Delivery before 37 completed weeks. Singleton births only.',[6,8,9,10],'50314 and 50316 had elevated preterm percentages after screening. High-volume ZIPs can also have a substantial number of preterm births even with rates close to the county average.'],
 LBW:['Low birth weight','Birth weight below 2,500 grams. Singleton births only.',[4,5,6,8],'50309 had the highest observed percentage, based on 30 of 324 births. Only 50314 met the statistical threshold. Low birth weight and preterm birth can overlap.']
};
const colors=['#d7f0e9','#91d5c5','#46b4a6','#147e7f','#064a59'],series={County:'Polk County'},sc=['#006a65','#b34a1f','#4762ad'];
const keys=Object.keys(stats),zips=Object.keys(stats.Late.z),params=new URLSearchParams(location.search);
let page=Math.max(0,pages.indexOf(params.get('view'))),metric=params.get('m')==='Smoke'?'Smoking':keys.includes(params.get('m'))?params.get('m'):'Late',zip=zips.includes(params.get('zip'))?params.get('zip'):'50314',tech=params.has('stat'),ci=params.has('ci'),zoom=false,tab='ZIP codes',order=2,dir=-1,filter='',byCount=false,which='report',visible=new Set(Object.keys(series)),period='recent';
const fmt=(v,d=1)=>v.toFixed(d)+'%', rate=v=>v?fmt(v[2],tech?2:1)+(v[0]<20?'*':''):'Withheld',interval=v=>v?fmt(v[3],tech?2:1)+' – '+fmt(v[4],tech?2:1):'—',qual=v=>v!=null&&v[5]<.05,qfmt=v=>v<.001?'&lt;0.001':v.toFixed(3);
const D=()=>stats[metric], I=()=>info[metric], cnt=v=>num(v[0])+' of '+num(v[1]), strength=v=>!v?'Withheld':qual(v)?'Elevated':'Threshold not met';
function button(attr,key,text,on,cl=''){return '<button class="'+cl+(on?' active':'')+'" data-'+attr+'="'+key+'"'+(on==null?'':' aria-pressed="'+on+'"')+'>'+text+'</button>'}
function select(id,choices,current,label){return '<select id="'+id+'" aria-label="'+label+'">'+choices.map(([k,n])=>'<option value="'+k+'" '+(k===current?'selected':'')+'>'+n+'</option>').join('')+'</select>'}
function spark(m,on){
 let vals=Object.values(stats[m].years).slice(-5).map(x=>x.County[2]), max=Math.max(...vals),min=Math.min(...vals),color=on?'#9ee7cb':'#12877e';
 let pts=vals.map((v,i)=>[3+23*i,32-(v-min)/(max-min)*24]),d='M'+pts.join(' L');
 return '<svg viewBox="0 0 99 39" aria-hidden="true"><path d="'+d+' L95 39 H3Z" fill="'+color+'" opacity=".12"/><path d="'+d+'" stroke="'+color+'" stroke-width="2.3" stroke-linejoin="round" fill="none"/><circle cx="95" cy="'+pts[4][1]+'" r="3" fill="'+color+'"/></svg>'
}
function cards(){return keys.map(k=>{
 let v=stats[k].g.County,on=k===metric;
 return button('metric',k,'<strong>'+info[k][0]+'</strong><div class="row"><span class="rate">'+rate(v)+'</span>'+spark(k,on)+'</div><small>'+cnt(v)+(k==='PTB'||k==='LBW'?' singletons':' births')+'</small>'+(ci?'<small>95% CI '+interval(v)+'</small>':''),on,'card')
}).join('')}
function legend(){
 let cuts=I()[2],names=['&lt;'+cuts[0]+'%',...cuts.slice(1).map((v,i)=>cuts[i]+'–&lt;'+v+'%'),cuts[3]+'%+','Withheld','Unrated'];
 return '<div class="legend">'+names.map((v,i)=>'<span><i class="dot" style="background:'+[...colors,'#95a6b1','#f2eee2'][i]+'"></i>'+v+'</span>').join('')+'</div><div class="legend"><span><i class="dot" style="border:2px solid #cf541f"></i>Elevated after screening</span><span>* 10–19 events</span><span>● Selected ZIP</span></div>'
}
function map(){
 let outlines='',labels='',paths='';
 for(let k of zips){
  let v=D().z[k],[d,x,y]=areas[k],i=v?I()[2].filter(c=>v[2]>=c).length:5,fill=colors[i]||'#95a6b1';
  paths+='<path role="button" aria-label="ZIP '+k+', '+rate(v)+'" aria-pressed="'+(k===zip)+'" data-z="'+k+'" data-tip="'+k+'" fill-rule="evenodd" d="'+d+'" fill="'+fill+'" stroke="white" stroke-width="1.25" vector-effect="non-scaling-stroke"/>';
  if(qual(v))outlines+='<path d="'+d+'" stroke="#c74a15" stroke-width="2.4" vector-effect="non-scaling-stroke"/>';
  if(zoom&&(x<102||x>262||y<211||y>409))continue;
  if(!zoom&&['50324','50325','50314','50316','50311','50309','50323','50266'].includes(k))continue;
  if(k===zip)continue;
  if(!zoom&&k==='50310')x-=3;
  let fs=zoom?6.2:11.8;
  if(k==='50309')y+=1;
  labels+='<text x="'+x+'" y="'+(y+(zoom?-1:3))+'" text-anchor="middle" fill="'+(i>=3&&i<5?'#fff':'#153649')+'" font-size="'+fs+'">'+k+(v&&v[0]<20?'*':'')+(zoom?'<tspan x="'+x+'" dy="7">'+(v?fmt(v[2]):'—')+'</tspan>':'')+'</text>'
 }
 let [,x,y]=areas[zip],s=zoom?.53:1;
 return '<div class="mapbox"><div class="loc">ZIP '+zip+' · '+rate(D().z[zip])+'</div><div class="north">↑<br>N</div><svg aria-label="Select a ZIP on the map or use the ZIP menu" viewBox="'+(zoom?'90 214 182 202':'-10 -10 458 478')+'"><defs><pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#cbdcde"/></pattern></defs><rect x="-600" y="-100" width="1600" height="800" fill="url(#dots)"/><path d="'+areas.County[0]+'" fill="#f2eee2" stroke="#829a9f" stroke-width="1.4"/>'+paths+'<g pointer-events="none" fill="none">'+outlines+'<path d="'+areas[zip][0]+'" stroke="#142d40" stroke-width="1.7" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/></g>'+labels+'<g pointer-events="none" transform="translate('+x+' '+y+') scale('+s+')"><circle r="6" fill="#142d40" stroke="white" stroke-width="2"/><circle r="10" fill="none" stroke="white" stroke-width="1.4"/></g></svg></div>'
}
function selected(){
 let v=D().z[zip],base=D().g.County,diff=v?v[2]-base[2]:0;
 return '<div class="row"><h2>ZIP profile</h2>'+select('zip',zips.map(k=>[k,'ZIP '+k]),zip,'Select a ZIP code')+'</div><div class="focus"><span class="tag">'+I()[0]+'</span>'+
 (!v?'<h2 class="pad">Withheld</h2><p>One to nine events or non-events. No rate or interval is displayed.</p>':
 '<div class="row"><div class="big">'+rate(v)+'</div><span class="pill '+(qual(v)?'warn':'')+'">'+strength(v)+'</span></div><div>'+cnt(v)+' with known status</div>'+(ci?'<p class="note">95% CI '+interval(v)+'</p>':'')+'<p class="note">'+Math.abs(diff).toFixed(tech?2:1)+' percentage points '+(diff>0?'above':'below')+' the county ('+rate(base)+').</p>'+(v[0]<20?'<p class="note">* Small sample. Interpret with caution.</p>':'')+(tech?'<div class="stat"><div>Observed / expected<b>'+v[6].toFixed(2)+'</b></div><div>Adjusted q<b>'+qfmt(v[5])+'</b></div><div>Smoothed share<b>'+fmt(v[7],2)+'</b></div><div>Crude risk ratio<b>'+(v[2]/base[2]).toFixed(2)+'</b></div></div>':''))+'</div>'
}
function bars(rows,field=2){
 const max=Math.max(...rows.map(([,v])=>v[field===2&&ci?4:field]))*1.04;
 return '<div class="bars">'+rows.map(([k,v])=>'<button class="bar '+(zip===k?'chosen':'')+'" data-z="'+k+'" data-tip="'+k+'"><span>'+k+'</span><span class="track"><i style="width:'+100*v[field]/max+'%"></i>'+(ci&&field===2?'<em style="left:'+100*v[3]/max+'%;width:'+100*(v[4]-v[3])/max+'%"></em>':'')+'</span><strong>'+(field===2?rate(v):num(v[0]))+'</strong></button>').join('')+'</div>'
}
function overview(){
 const rows=Object.entries(D().z).filter(([,v])=>v&&(byCount||qual(v))).sort((a,b)=>b[1][byCount?0:2]-a[1][byCount?0:2]);
 return '<div class="grid"><section class="panel"><div class="row"><h2>'+I()[0]+'</h2><div class="switch">'+button('zoom','0','County',!zoom)+button('zoom','1','Des Moines',zoom)+'</div></div><p class="sub">'+I()[1]+'</p>'+map()+legend()+'<p class="note">Select a ZIP to explore. Census areas approximate postal ZIPs within Polk County. '+(ci?'Intervals appear in the profile and rate comparisons.':'')+'</p></section><aside class="panel">'+selected()+'<div class="focus"><div class="row"><h3>'+(byCount?'Largest counts':'Elevated rates')+'</h3><button class="minor" data-flip="1">'+(byCount?'Show elevated rates':'Show counts')+' ⇄</button></div>'+bars(rows.slice(0,byCount?5:9),byCount?0:2)+'<button class="minor" data-tab="ZIP codes">Explore all 29 ZIPs →</button></div></aside></div>'+
 (page===1?'<section class="panel"><h2>All measures in '+zip+'</h2>'+gridTable(['Indicator','Events','Known','Share',...(ci?['95% CI']:[]),'Screen'],keys.map(m=>{let v=stats[m].z[zip];return [info[m][0],v?num(v[0]):'—',v?num(v[1]):'—',rate(v),...(ci?[interval(v)]:[]),strength(v)]}))+'</section>':
 '<section class="panel trio"><article><div class="tag">Planning insight</div><p>'+I()[3]+'</p></article><article><div class="tag">Where to start</div><p>For prenatal outreach, review 50314, 50316, 50311 and 50315. For appointment capacity, also consider 50317 and 50310, where case counts were high.</p></article><article><div class="tag">Beyond the map</div><p>Compare countywide trends and differences by race and ethnicity. These figures describe births and cannot establish why outcomes differ.</p><button class="minor pad" data-tab="Race & ethnicity">Compare groups →</button></article></section>')
}
function gridTable(head,rows){return '<div class="scroll"><table><thead><tr>'+head.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}

const groupsNote='County estimates include residents outside the 29 comparison ZIP codes. Each year uses births with known status for the selected measure.';
function trends(){
 let years=Object.keys(D().years).filter(y=>period==='all'||+y>=2020), lines=Object.keys(series).filter(k=>visible.has(k));
 let max=Math.ceil(Math.max(...years.flatMap(y=>lines.map(k=>D().years[y][k][ci?4:2])))/5)*5;
 let x=i=>54+804*i/(years.length-1),y=v=>304-276*v/max;
 let svg='';
 for(let j=0;j<=5;j++){let py=y(j*max/5);svg+='<path d="M54 '+py+'H858" stroke="#dce7e9"/><text x="43" y="'+(py+5)+'" text-anchor="end">'+j*max/5+'%</text>'}
 years.forEach((year,i)=>{if(years.length<12||i%2===0&&i!==years.length-2||i===years.length-1)svg+='<text x="'+x(i)+'" y="330" text-anchor="middle">'+year+'</text>'});
 for(let k of lines){
  const col=sc[Object.keys(series).indexOf(k)],pts=j=>years.map((yr,i)=>x(i)+','+y(D().years[yr][k][j]));
  if(ci)svg+='<polygon points="'+pts(3).concat(pts(4).reverse()).join(' ')+'" fill="'+col+'" opacity=".12"/>';
  svg+='<polyline fill="none" stroke="'+col+'" stroke-width="3" points="'+pts(2).join(' ')+'"/>';
  years.forEach((yr,i)=>svg+='<circle tabindex="0" role="img" aria-label="'+series[k]+' '+yr+' '+rate(D().years[yr][k])+'" data-tip="'+yr+'-'+k+'" cx="'+x(i)+'" cy="'+y(D().years[yr][k][2])+'" r="5" fill="'+col+'" stroke="white" stroke-width="1.7"/>');
 }
 let yr0=years[0];
 return '<section class="panel"><div class="row"><h2>'+I()[0]+' · '+yr0+'–2024</h2>'+select('period',[['all','All comparable years'],['recent','2020–2024']],period,'Time period')+'</div><p class="sub">'+I()[1]+' The cards above show the five-year period.</p><div class="chips pad">'+Object.keys(series).map((k,i)=>button('line',k,'<i class="dot" style="background:'+sc[i]+'"></i> '+series[k],visible.has(k))).join('')+'</div><div class="wide"><svg role="group" aria-label="Annual percentages" class="chart" viewBox="0 0 902 350">'+svg+'</svg></div><p class="note">'+(ci?'Shading shows 95% Wilson confidence intervals. ':'')+groupsNote+'</p><div class="call">'+lines.map(k=>series[k]+': '+rate(D().years[yr0][k])+' in '+yr0+' to '+rate(D().years[2024][k])+' in 2024.').join(' ')+'</div></section><section class="panel"><div class="row"><h2>Annual estimates</h2><button class="minor" data-tab="Annual">Detailed table →</button></div>'+gridTable(['Year',...lines.map(k=>series[k])],years.map(yr=>[yr,...lines.map(k=>{let v=D().years[yr][k];return rate(v)+(ci?' ('+interval(v)+')':'')})]))+'</section>'
}
const tabs=['ZIP codes','County','Race & ethnicity','Annual'];
function tableData(){
 let detailed=tech&&tab==='ZIP codes', labels=['ZIP code','Area','Maternal group','Year · area'];
 let cols=[[labels[tabs.indexOf(tab)],-1],['Share',2],...(ci?[['95% lower',3],['95% upper',4]]:[]),['Events',0],['Known',1],...(tab==='ZIP codes'?[['Screen',8]]:[]),...(detailed?[['O / E',6],['q value',5],['Smoothed',7]]:[])];
 let data=tab===tabs[0]?Object.entries(D().z):tab===tabs[1]?Object.entries(D().g).map(([k,v])=>[series[k],v]):tab===tabs[2]?Object.entries(D().race):Object.entries(D().years).flatMap(([yr,d])=>Object.entries(d).map(([k,v])=>[yr+' · '+series[k],v]));
 let rows=data.filter(([k])=>k.toLowerCase().includes(filter.toLowerCase())).sort(([k,v],[j,w])=>{
  if(order===-1)return dir*k.localeCompare(j);
  if(!v||!w)return v?-1:w?1:k.localeCompare(j);
  return dir*(order===8?strength(v).localeCompare(strength(w)):v[order]-w[order])
 });
 return {cols,rows}
}
function value(k,v,i,plain=false){
 if(i===-1)return tab===tabs[0]&&!plain?'<button class="minor" data-jump="'+k+'">'+k+' ↗</button>':k;
 if(!v)return i===2?'Withheld':'—';
 if(i===8)return strength(v);
 if(plain)return String(v[i]);
 if(i<2)return num(v[i]);
 if(i===2)return rate(v);
 if(i===5)return qfmt(v[i]);
 if(i===6)return v[i].toFixed(2);
 return fmt(v[i],tech?2:1)
}
function tableBody(){
 let {rows,cols}=tableData();
 return rows.length?gridTable(cols.map(([n,i])=>button('sort',i,n+(order===i?dir<0?' ↓':' ↑':' ↕'))),rows.map(([k,v])=>cols.map(([,i])=>value(k,v,i)))):'<p class="pad">No results. Try a different search.</p>'
}
function tables(){return '<section class="panel"><div class="row"><h2>'+I()[0]+'</h2><button data-csv="1" class="btn">Download CSV ↓</button></div><p class="sub">'+I()[1]+'</p><div class="row pad"><div class="chips">'+tabs.map(n=>button('tab',n,n,n===tab)).join('')+'</div><input type="search" id="find" aria-label="Search table" placeholder="Filter rows…"></div><div id="results">'+tableBody()+'</div><p class="note">'+(tab===tabs[2]?'NH = non-Hispanic. Hispanic includes any race. Unknown race or ethnicity is excluded.':tab===tabs[0]?'Select a ZIP to open its profile. Asterisks indicate 10–19 events. Withheld rates and counts are excluded from the export.':groupsNote)+'</p></section>'}
const publications=[
 ['report','Integrated report',19,'Executive summary and four chapters on geographic differences, outcomes, prenatal care and cigarette smoking. The 90-day plan starts on page 19.'],
 ['priority-zips','Priority ZIP codes',2,'Compare overlapping concerns with resident birth counts to plan outreach and assess staffing.'],
 ['birth-outcomes','Birth outcomes',2,'Preterm birth and low birth weight among singleton births.'],
 ['prenatal-care','Prenatal care',2,'Where care started late or families went without care, and how to investigate delays.'],
 ['cigarette-smoking','Cigarette smoking',2,'First-trimester smoking, local differences and opportunities for voluntary coaching.'],
 ['technical-appendix','Technical appendix',14,'Methods, field definitions, limitations, uncertainty and results for all 29 ZIP codes.']
];
function docs(){
 const [id,label,count,detail]=publications.find(x=>x[0]===which)||publications[0];
 const file=id+'.pdf?v=3';
 return '<section class="panel publications"><div class="row"><h2>Publications</h2><strong>December 2026 · v3</strong></div><div class="pubChoices">'+publications.map(([key,title])=>button('doc',key,title,id===key)).join('')+'</div><div class="row"><h3>'+label+' · '+count+' pages</h3><div class="actions"><a class="btn" target="_blank" rel="noopener" href="'+file+'">Open PDF ↗</a><a class="btn primary" download href="'+file+'">Download PDF</a><a class="btn" download href="'+id+'.docx?v=3">Download Word</a></div></div><p class="sub pad">'+detail+'</p><object class="doc" data="'+file+'" type="application/pdf" aria-label="'+label+'"><a href="'+file+'">Open '+label+'</a></object></section>'
}
function methods(){return '<section class="panel"><h3>How to read these figures</h3><p class="note pad">The four cards show county percentages among births with known status. Mini charts show each annual pattern from 2020 to 2024 on its own scale. Preterm and low-weight births can overlap. Estimates describe births, not causes or clinic quality. '+(metric==='Late'?'Care timing is estimated from month-level dates. Comparable no-care coding begins in 2015. Recent recording changes remain under review. ':'')+'ZIP rates with 1–9 events or non-events are withheld. An asterisk marks 10–19 events. Unrated areas fall outside the 29 ZIPs. An elevated ZIP passed the statistical screen against the rest of Polk County. An inconclusive result does not establish equal rates.</p>'+
 (tech||ci?'<p class="note">95% Wilson intervals assume independent births. The ZIP screen uses one-sided Fisher exact tests with Benjamini–Hochberg correction across tested ZIPs and indicators in the same cohort (q &lt; 0.05). O / E divides observed events by expected events using county age-specific rates. Smoothed shares use empirical Bayes beta-binomial estimates. Maps show crude percentages. Annual and group results are descriptive.</p>':'')+'<p class="note">Source: Iowa HHS, DSA2018-30. Geography: 2020 Census ZIP Code Tabulation Areas clipped to Polk County. <a target="_blank" href="report.pdf#page=10">Technical appendix ↗</a></p></section>'}
function render(){
 $('tip').hidden=true;
 $('nav').innerHTML=pages.map((n,i)=>button('page',i,n,page===i)).join('');
 document.querySelectorAll('[data-mode]').forEach(b=>{let on=(b.dataset.mode==='stats')===tech;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)});
 $('ci').checked=ci;$('mode').parentElement.style.display=page===4?'none':'flex';$('cards').hidden=page===4;$('cards').style.display=page===4?'none':'grid';$('cards').innerHTML=cards();
 $('content').innerHTML=(page<=1?overview():page===2?trends():page===3?tables():docs())+(page===4?'':methods());
 if($('find'))$('find').value=filter;
 const p=new URLSearchParams({view:pages[page],m:metric,zip});if(tech)p.set('stat','1');if(ci)p.set('ci','1');if(page===4)p.set('doc',which);
 if(location.protocol.startsWith('http'))history.replaceState(null,'','?'+p)
}
function download(){
 const {cols,rows}=tableData(), rowsout=rows.filter(([,v])=>v).map(([k,v])=>[I()[0],tab==='Annual'?'Annual':'2020–2024',...cols.map(([,i])=>value(k,v,i,true)),v[0]<20?'10–19 events':'']);
 const csv=[['Measure','Period',...cols.map(([n,i])=>n+([2,3,4,7].includes(i)?' (%)':'')),'Reliability'],...rowsout].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));link.download='Polk_'+metric+'_'+tab.replaceAll(' ','_')+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2500)
}
function changeTab(n){tab=n;page=3;filter='';order=tab==='Annual'?-1:2;dir=-1}
function choose(k){zip=k;if(zoom){let [,x,y]=areas[k];if(x<102||x>262||y<211||y>409)zoom=false}}
document.addEventListener('click',e=>{
 let a=e.target.closest('button,[data-z]');if(!a)return;let d=a.dataset,scroll=false;
 if(d.page!=null){page=+d.page;filter='';if(page===1)zoom=['50309','50310','50311','50312','50313','50314','50315','50316','50317','50320','50321'].includes(zip);if(!page)zoom=false}
 else if(d.metric){metric=d.metric;if(page===4)page=0}
 else if(d.mode){tech=d.mode==='stats';ci=tech}
 else if(d.z){choose(d.z)}
 else if(d.jump){page=1;zoom=false;choose(d.jump);scroll=true}
 else if(d.zoom!=null){zoom=!!+d.zoom;if(zoom&&!['50309','50310','50311','50312','50313','50314','50315','50316','50317','50320','50321'].includes(zip))zip='50314'}
 else if(d.flip)byCount=!byCount;
 else if(d.tab){changeTab(d.tab);scroll=true}
 else if(d.sort!=null){dir=order===+d.sort?-dir:1;order=+d.sort}
 else if(d.line){if(visible.has(d.line)){if(visible.size>1)visible.delete(d.line)}else visible.add(d.line)}
 else if(d.doc)which=d.doc;
 else if(d.csv)return download();
 else return;
 let focus=e.detail===0,attr=Object.keys(d)[0];render();
 if(scroll)$('content').scrollIntoView({block:'start'});
 if(focus){let node=[...document.querySelectorAll('[data-'+attr+']')].find(b=>b.dataset[attr]===d[attr]&&b.tagName==='BUTTON');(node||$('content')).focus({preventScroll:true})}
});
document.addEventListener('change',e=>{let a=e.target;if(a.id==='ci')ci=a.checked;else if(a.id==='zip')choose(a.value);else if(a.id==='period')period=a.value;else return;render();$(a.id)?.focus({preventScroll:true})});
document.addEventListener('input',e=>{if(e.target.id==='find'){filter=e.target.value;$('results').innerHTML=tableBody()}});
function tip(e){
 let el=e.target.closest('[data-tip]'),tt=$('tip');if(!el){tt.hidden=true;return}
 let [k,j]=el.dataset.tip.split('-'),v=j?D().years[k][j]:D().z[k];
 tt.innerHTML='<b>'+(j?series[j]+' · '+k:'ZIP '+k)+' · '+rate(v)+'</b>'+(v?cnt(v)+(ci?'<br>95% CI '+interval(v):'')+(!j?'<br>'+strength(v):''):'Small count protected');
 tt.hidden=false;let r=el.getBoundingClientRect();tt.style.left=Math.max(6,Math.min(innerWidth-tt.offsetWidth-8,(e.clientX||r.left)+16))+'px';tt.style.top=Math.max(6,Math.min(innerHeight-tt.offsetHeight-8,(e.clientY||r.top)+16))+'px'
}
document.addEventListener('pointermove',tip);document.addEventListener('focusin',tip);document.addEventListener('pointerout',()=>{$('tip').hidden=true});document.addEventListener('keydown',e=>{if(e.key==='Escape')$('tip').hidden=true});
if(page===1)zoom=areas[zip][1]>102&&areas[zip][1]<262&&areas[zip][2]>211&&areas[zip][2]<409;
if(params.get('doc')==='summary')which='priority-zips';else if(publications.some(x=>x[0]===params.get('doc')))which=params.get('doc');
render();

