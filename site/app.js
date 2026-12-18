const $=s=>document.querySelector(s),main=$('main'),nav=$('nav')
const pages=[
['stock','Inventory','What should we reorder?',inventory],
['sales','Sales follow-up','Two leads are due today.',sales],
['policy','Policy search','Show me the policy.',policy],
['invoice','Invoice audit','Did we get paid?',invoice],
['support','Support queue','Route a new request.',()=>main.insertAdjacentHTML('beforeend','<iframe title="Ticket classifier" src="support.html"></iframe>')],
['booking','Appointments','Find a time to talk.',booking],
['research','Research','Build a reading list.',research]]
function render(){
 main.oninput=null
 const p=pages.find(x=>x[0]===location.hash.slice(1))||pages[0]
 nav.innerHTML=pages.map(x=>`<a class="${x===p?'active':''}" href="#${x[0]}">${x[1]}</a>`).join('')
 main.innerHTML=`<small>0${pages.indexOf(p)+1} &nbsp; / &nbsp; ${p[1].toUpperCase()}</small><h1>${p[2]}</h1>`
 p[3]()
}
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
function inventory(){
 main.innerHTML+=`<p>Plan the week of 5 December 2011 from the prior 52 weeks of UK retailer sales. Adjust the example stock levels to see the purchase recommendation.</p>
 <select aria-label="Product" id=item>${stock.map((s,i)=>`<option value="${i}">${s.sku} · ${s.name}</option>`).join('')}</select>
 <article class=ink id=chart></article><div class=row><label>On hand <input id=qty type=number min=0 value=80></label><label>Incoming <input id=incoming type=number min=0 value=0></label><label>Lead time (weeks) <input id=weeks type=number min=1 max=12 value=1></label><label>Buffer <input id=extra type=number min=0 value=20></label><select aria-label="Model" id=method><option>4-week average</option><option>Random forest</option><option>Last week</option></select></div>
 <article><h2>Which forecast held up?</h2><p>Mean absolute error in units across 24 products and 12 unseen weeks. Lower is better.</p>
 <div class=row><b>4-week average · 176.5</b><span>Random forest · 199.9</span><span>Last week · 213.3</span></div></article>
 <small>Demand is held constant for each week of lead time. Incoming orders are assumed to arrive before replenishment. Sales exclude credits and may understate demand during stockouts. <a href="https://doi.org/10.24432/C5BW33">D. Chen · UCI Online Retail · CC BY 4.0</a></small>`
 function draw(){
 const {sales:s,forecast:f}=stock[$('#item').value],m=$('#method').selectedIndex
 const y=f.map((v,i)=>[mean(s.slice(i+36,i+40)),v,s[i+39]][m]),n=Math.ceil(y[12])
 const max=Math.max(...s.slice(40),...y,1),points=a=>a.map((v,i)=>[15+i*55,162-v*145/max].join(',')).join(' ')
 const vals=['#qty','#extra','#incoming','#weeks'].map(k=>$(k).valueAsNumber)
 const order=orderSize(n,...vals)
 $('#chart').innerHTML=`<div class=row><div><small>Weekly forecast · units</small><br><strong>${n}</strong></div><div><small>Order · units</small><br><strong>${order}</strong></div></div>
 <svg viewBox="0 0 700 188" role=img aria-label="Last twelve weekly sales versus forecast"><path stroke="#ffffff38" d="M15 15H675 M15 90H675 M15 162H675"/><polyline fill="none" stroke="white" stroke-width="3" points="${points(s.slice(40))}"/><polyline fill="none" stroke="#e2f29c" stroke-dasharray="8 4" stroke-width="4" points="${points(y)}"/><circle cx="675" cy="${162-y[12]*145/max}" r="6" fill="#e2f29c"/></svg>
 <div class=row><small>━ Actual sales &nbsp; ┄ Forecast</small><small>12 Sep — 05 Dec</small></div>`
 }
 main.oninput=draw;draw()
}
const approved=new Set()
function sales(){
 main.innerHTML+=`<p>18 Dec 2026 · Six sample rows from the n8n workflow. Edit a reviewed Qwen draft before approving a local copy. Nothing is sent.</p>`+leads.map((r,i)=>`<section><div class=row><b>${r.name} · ${r.topic}</b><small>${r.id} / ${r.reason}</small></div>${r.reason==='Review'?`<textarea aria-label="Draft for ${r.name}"></textarea><label><input type=checkbox> I checked the terms and any offers</label> <button data-i="${i}">Approve & download draft</button>`:''}</section>`).join('')+'<p><a download href="workflow.json">Download the n8n workflow ↓</a> · Template drafts included</p>'
 main.querySelectorAll('button').forEach(b=>{
 const r=leads[b.dataset.i],t=b.parentElement.querySelector("textarea"),check=b.parentElement.querySelector("input");b.disabled=true;check.onchange=()=>b.disabled=!check.checked;t.oninput=()=>{check.checked=false;b.disabled=true};t.value=r.name+', '+(r.id==='L-44'?'how is the trial going so far?':drafts[r.id].replace(/^./,c=>c.toLowerCase()))
 if(approved.has(r.id)){b.textContent="Already approved";check.disabled=b.disabled=t.readOnly=true;t.hidden=true}
 b.onclick=()=>{if(!approved.has(r.id)&&check.checked&&t.value.trim()){download(r.id+'.txt',t.value);b.textContent='Approved';approved.add(r.id);check.disabled=b.disabled=t.readOnly=true}}
 })
}
function download(name,body){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function policy(){
 main.innerHTML+=`<p>Search 32 passages from four fictional Meridian Labs PDFs. Choose a saved Nomic search or type keywords for live browser matching.</p>
 <select aria-label="Examples" id=q>${Object.keys(saved).map(q=>`<option>${q}</option>`).join('')}</select>
 <input aria-label="Keywords" id=words placeholder="Try probation or contractors"><div id=hits></div>`
 function find(){
 const w=$('#words').value.trim().toLowerCase().split(/\s+/).filter(Boolean)
 const ids=w.length?facts.map((f,i)=>i).filter(i=>w.every(k=>facts[i][2].toLowerCase().includes(k))):saved[$('#q').value]
 $('#hits').innerHTML=ids.length?ids.map(i=>`<article><small>${facts[i][0]} · p. ${facts[i][1]}</small><p>${facts[i][2]}</p></article>`).join(''):'No matching passage. Ask the policy owner.'
 }
 $('#words').oninput=find;$('#q').onchange=()=>{$('#words').value='';find()};find()
}
function invoice(){
 main.innerHTML+=`<p><a href="sample-audit.xlsx">Download the 30-PDF audit ↓</a> · <a href="https://github.com/Nadercr7/applied-ai-workbench/blob/main/pipeline.py">Python extraction</a></p><p>Change the second receipt for B105 to see how split payments affect the review queue. Amounts in USD.</p>
 <label>Receipt T05 <input type=number min=0 step=0.01 id=amount value=120></label>
 <article id=ledger></article><button id=csv>Export current audit ↓</button> &nbsp; <a href="Reconciliation.xlsx">Original Excel example ↓</a>`
 function run(){
 const a=$('#amount')
 if(!a.checkValidity()||!a.value){$('#ledger').textContent='Enter a valid receipt amount.';$('#csv').disabled=true;return}
 const rows=[[1280,1280],[960,640],[480,480],[720,0],[300,180+a.valueAsNumber],[0,95]].map(([due,paid],i)=>{
 const diff=Math.round((due-paid)*100)/100
 return ['B10'+(i+1),due,paid.toFixed(2),i===2||!due?'':diff,i===2?'Duplicate invoice':!due?'Missing invoice':!diff?'Matched':diff>0?'Outstanding':'Overpaid']})
 $('#ledger').innerHTML=rows.map(([id,d,p,delta,s])=>`<section class=row><b>${id}</b><span>$${p} paid / $${d} billed</span><b>${s} ${delta?'$'+Math.abs(delta):''}</b></section>`).join('')
 $('#csv').disabled=false;$('#csv').onclick=()=>download('audit.csv','Invoice,Billed,Paid,Balance,Review\r\n'+rows.join('\r\n'))
 }
 $('#amount').oninput=run;run()
}
const booked=new Set()
function booking(){
 main.innerHTML+=`<p>Try a 30-minute consultation tomorrow, in UTC. This sandbox creates a calendar file only. No shared calendar or phone line is connected.</p>
 <article><label>Request <input id=time value="10:00" type=time></label> <button id=voice>Use microphone</button>
 <p>Available hours · 09:00, 10:00 and 14:00. Try saying “ten AM”. Your browser may process speech online.</p><label>Display time in <select id=zone><option>UTC</option><option>Africa/Cairo</option><option>Europe/London</option><option>America/New_York</option><option>Asia/Dubai</option></select></label><output id=slot></output><button id=reserve>Confirm & download .ics</button> <button id=cancel hidden>Release sample slot</button></article>`
 const el=$('#time'),btn=$('#reserve'),msg=$('#slot'),tomorrow=new Date(Date.now()+86400000).toISOString().slice(0,10)
 const check=()=>{btn.disabled=!['09:00','10:00','14:00'].includes(el.value)||booked.has(tomorrow+el.value);msg.textContent=btn.disabled?'Unavailable. Pick another hour.':slotTime(tomorrow,el.value,$('#zone').value)}
 const cancel=$('#cancel')
 function refresh(){check();cancel.hidden=!booked.has(tomorrow+el.value)}
 cancel.onclick=()=>{booked.delete(tomorrow+el.value);refresh();msg.textContent+=' · Released in this tab only. Delete any imported calendar event separately.'}
 el.oninput=refresh;$('#zone').onchange=refresh;refresh()
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!Speech)$('#voice').hidden=true
 $('#voice').onclick=()=>{
 const rec=new Speech();rec.lang='en-US';btn.disabled=true;msg.textContent='Listening…'
 rec.onerror=()=>msg.textContent='Use the time field to continue.'
 rec.onresult=e=>{const x=e.results[0][0].transcript.toLowerCase().replaceAll('.','').trim()
 el.value=/^(9|nine)(:00)?\s*am$/.test(x)?'09:00':/^(10|ten)(:00)?\s*am$/.test(x)?'10:00':/^(2|two)(:00)?\s*pm$/.test(x)?'14:00':'';refresh()}
 rec.start()}
 btn.onclick=()=>{
 check();if(btn.disabled)return
 const t=tomorrow.replaceAll('-','')+'T'+el.value.replace(':','')+'00Z'
 booked.add(tomorrow+el.value)
 download('consultation.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Operations Lab//EN','BEGIN:VEVENT','UID:'+t+'@example.invalid','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+t,'DURATION:PT30M','SUMMARY:Demo consultation','END:VEVENT','END:VCALENDAR',''].join('\r\n'))
 cancel.hidden=false;btn.disabled=true;msg.textContent='Reserved in this tab until refresh.'}
}
function research(){
 main.innerHTML+=`<p>Search public Crossref metadata, open the original papers and export a shortlist. Only the query goes to Crossref when you click search. Use public topics.</p>
 <input aria-label="Research topic" id=topic value="retail demand forecasting"> <button id=search>Search Crossref</button><article id=papers></article><button id=save>Save selected citations ↓</button>`
 const box=$('#papers'),save=$('#save'),search=$('#search')
 function show(rows){
 box.replaceChildren();save.disabled=true
 for(const [title,doi,year] of uniquePapers(rows)){
 const line=document.createElement('section'),pick=document.createElement('input'),link=document.createElement('a')
 pick.type='checkbox';pick.setAttribute('aria-label','Select '+title);link.href='https://doi.org/'+doi;link.textContent=title+' ('+year+')';link.target='_blank';link.rel='noopener'
 const note=document.createElement('input');note.placeholder='Evidence or caveat after reading';note.setAttribute('aria-label','Reading note for '+title);note.style.width='100%';line.append(pick,' ',link,note);box.append(line)}
 const selected=()=>Array.from(box.querySelectorAll('input:checked'),x=>x.nextElementSibling)
 box.onchange=()=>save.disabled=!selected().length
 save.onclick=()=>download('sources.txt',selected().map(x=>x.textContent+' '+x.href+' | '+(x.nextElementSibling.value.trim()||'Metadata only — unverified')).join('\n'))
 }
 const examples=[['Online Retail · UCI dataset','10.24432/C5BW33',2015],['Bike Sharing · UCI dataset','10.24432/C5W894',2013]]
 show(examples)
 search.onclick=async()=>{
 const q=$('#topic').value.trim();if(!q)return
 search.disabled=save.disabled=true;box.textContent='Looking up sources…'
 try{const res=await fetch('https://api.crossref.org/works?rows=8&query.title='+encodeURIComponent(q),{signal:AbortSignal.timeout(12000)})
 const items=(await res.json()).message.items.filter(x=>x.title?.length&&x.DOI)
 if(!items.length)box.textContent='No results.'
 else show(items.map(x=>[x.title[0],x.DOI,x.issued?.['date-parts']?.[0]?.[0]||'undated']))}
 catch{show(examples);box.prepend('Search unavailable. Showing sample datasets.')}
 finally{search.disabled=false}}
}
window.onhashchange=render;render()

