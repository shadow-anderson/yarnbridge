'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const fmt=new Intl.NumberFormat('en-IN',{maximumFractionDigits:2});
const n=(v,max)=>Math.max(0,Math.min(max,Number(v)||0));
const menu=$('.menu');
function closeMenu(){menu.setAttribute('aria-expanded','false');$('#menu').classList.remove('open');}
menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';if(open)closeMenu();else{menu.setAttribute('aria-expanded','true');$('#menu').classList.add('open');}});
$('#menu').addEventListener('click',e=>{if(e.target.closest('a'))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){closeMenu();menu.focus();}});
all('[data-role]').forEach(a=>{a.href=a.dataset.role==='buyer'?'#buyer-card':'#mill-card';});
function calculate(){
 const amounts=[0,1,2].map(i=>n($('#qty'+i).value,1000));
 const total=amounts.reduce((a,b)=>a+b,0);
 const single=total*1000*n($('#retail').value,10000), group=total*1000*n($('#bulk').value,10000);
 const delta=single-group;
 $('#tonnes').textContent=fmt.format(total);
 all('.volume-bar i').forEach((el,i)=>{el.style.flex=String(total?amounts[i]:1);el.hidden=total>0&&!amounts[i];});
 $('#saving').textContent=!total?'Enter an order quantity to compare quotes.':Math.abs(delta)<.005?'No price difference in this example':'₹'+fmt.format(Math.abs(delta))+(delta>0?' lower':' higher')+' with the pooled quote';
 $('#quote-detail').textContent='₹'+fmt.format(single)+' separately vs ₹'+fmt.format(group)+' pooled.';
}
all('.calc-controls input').forEach(i=>i.addEventListener('input',calculate));calculate();
const profiles={spun:{fibre:['100% cotton','65/35 polyester–cotton','100% viscose'],count:['30 Ne','20 Ne','40 Ne'],method:['Ring-spun','Open-end','Compact'],ply:['Single','Two-ply'],twist:['Z','S'],grade:'Combed, standard mill grade',labels:['Count (Ne)','Spinning method','Ply','Twist direction']},filament:{fibre:['100% polyester','100% nylon','100% polypropylene'],count:['150 denier','75 denier','300 denier'],method:['Draw-textured (DTY)','Fully drawn (FDY)'],ply:['48 filaments','36 filaments','72 filaments'],twist:['Semi-dull','Bright','Full dull'],grade:'First quality',labels:['Linear density','Filament type','Filament count','Lustre']}};
const specFields=['fibre','count','method','ply','twist'];
function showProfile(){
 const p=profiles[$('#cat').value];
 specFields.forEach(k=>$('#'+k).replaceChildren(...p[k].map(v=>new Option(v,v))));
 ['count','method','ply','twist'].forEach((key,i)=>$('#'+key+'-label span').textContent=p.labels[i]);
 $('#grade').value=p.grade; match();
}
function match(){
 const p=profiles[$('#cat').value];
 const differs=specFields.filter(k=>$('#'+k).value!==p[k][0]).map(k=>k==='fibre'?'fibre':p.labels[specFields.indexOf(k)-1].toLowerCase());
 if($('#grade').value.trim().toLowerCase()!==p.grade.toLowerCase())differs.push('quality grade');
 if($('#region').value!=='Ludhiana')differs.push('delivery cluster');
 if($('#window').value!=='15–30 days')differs.push('delivery window');
 if($('#payment').value!=='Net 30')differs.push('payment terms');
 const qty=Number($('#spec-qty').value);
 $('#match-title').textContent=differs.length?'Keep this requirement separate':'Matches the sample profile';
 $('#match-copy').textContent=differs.length?'Needs review: '+differs.join(', ')+'.':qty>0?fmt.format(qty)+' t could join the illustrative 18 t pool, for '+fmt.format(qty+18)+' t total.':'Enter a positive quantity to see the pooled volume.';
}
$('#spec').addEventListener('submit',e=>e.preventDefault());
$('#cat').addEventListener('change',showProfile);$('#spec').addEventListener('input',match);$('#spec').addEventListener('change',match);showProfile();
const dialog=$('#interest'), form=$('#interest-form'), fields=$('#fields'), draft=$('#draft');
let role='',draftValue='',opener;
const baseFields=[['Name','text'],['Company','text'],['Business email','email'],['Phone number','tel'],['City / location','text']];
const roleFields={buyer:[['Textile sector',['Weaving','Knitting','Nonwoven','Technical textiles','Other']],['Approximate procurement volume (tonnes)','number'],['Interest in collective purchasing',['Interested','Need more details','Not yet']],['Yarn requirements','textarea']],mill:[['Yarn categories manufactured','textarea'],['Approximate monthly capacity (tonnes)','number'],['Interest in participating',['Interested','Need more details','Not yet']]]};
function field(label,kind){
 const wrap=document.createElement('label');wrap.append(label);
 let input;
 if(Array.isArray(kind)){input=document.createElement('select');input.append(new Option('Select one',''),...kind.map(v=>new Option(v,v)));}
 else if(kind==='textarea'){input=document.createElement('textarea');input.maxLength=800;wrap.className='wide';}
 else {input=document.createElement('input');input.type=kind;
 if(kind==='number'){input.min='.1';input.step='.1';input.max='100000';}
 else input.maxLength=100;
 if(kind==='tel'){input.minLength=7;input.maxLength=24;input.title='Enter 7 to 24 characters using digits, spaces and phone punctuation.';}
 }
 input.required=true;input.name=label;wrap.append(input);return wrap;
}
all('[data-open]').forEach(btn=>btn.addEventListener('click',()=>{
 opener=btn;role=btn.dataset.open;draftValue='';$('#draft-text').textContent='';fields.replaceChildren(...[...baseFields,...roleFields[role]].map(x=>field(...x)));$('#dialog-title').textContent=role==='buyer'?'Procurement requirement':'Mill expression of interest';form.hidden=false;draft.hidden=true;dialog.showModal();
}));
form.addEventListener('submit',e=>{
 e.preventDefault(); const data=[...new FormData(form)].map(([k,v])=>[k,v.trim()]);
 const empty=data.find(([,v])=>!v);
 if(empty){const input=form.elements.namedItem(empty[0]);input.setCustomValidity('Enter a value.');input.reportValidity();return;}
 const tel=form.elements.namedItem('Phone number');if(!/^[+0-9 ().-]+$/.test(tel.value)||(tel.value.match(/[0-9]/g)||[]).length<7){tel.setCustomValidity('Enter at least seven digits.');tel.reportValidity();return;}
 draftValue=['YarnBridge | '+$('#dialog-title').textContent,'LOCAL DRAFT • Not sent or submitted','',...data.map(([k,v])=>k+': '+v)].join('\n');
 $('#draft-text').textContent=draftValue;
 form.hidden=true;draft.hidden=false;$('#download').focus();
});
form.addEventListener('input',e=>{if(e.target.setCustomValidity)e.target.setCustomValidity('');});
$('#edit').addEventListener('click',()=>{draft.hidden=true;form.hidden=false;fields.querySelector('input')?.focus();});
$('#download').addEventListener('click',()=>{if(!draftValue)return;const url=URL.createObjectURL(new Blob([draftValue],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='yarnbridge-'+role+'-draft.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);});
dialog.addEventListener('close',()=>{form.reset();draftValue='';$('#draft-text').textContent='';opener?.focus();});
all('dialog .close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
all('[data-info]').forEach(b=>b.addEventListener('click',()=>{const privacy=b.dataset.info==='privacy';$('#info-title').textContent=privacy?'Privacy notice':'Concept-stage terms';$('#info-copy').textContent=privacy?'This concept site does not submit form data, use persistent browser storage for drafts, or include tracking scripts. The hosting provider may process routine request logs. Use sample details when trying the forms. A downloaded draft is stored on your device.':'The calculator uses illustrative assumptions, not quotations. This site does not place orders, exchange payments, provide guarantees or create commercial commitments.';$('#info').showModal();}));
$('#share').addEventListener('click',async()=>{
 const url=location.origin+location.pathname;
 try{await navigator.clipboard.writeText(url);$('#share-status').textContent='Site link copied.';$('#share-fallback')?.remove();}
 catch{let input=$('#share-fallback');if(!input){input=document.createElement('input');input.id='share-fallback';input.readOnly=true;input.setAttribute('aria-label','Copy site address');$('#share-status').after(input);}input.value=url;input.focus();input.select();$('#share-status').textContent='Select and copy this site address.';}
});
$('#year').textContent=new Date().getFullYear();
