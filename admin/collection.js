/* Shared list + workspace editor for schema-driven collections (investigations / categories / tags). */
(function(){
'use strict';
var A=window.TORADMIN;
var LBL={
 ar:{category:'الفئة',related_articles:'معرفات الرايتبس ذات الصلة',related_challenges:'معرفات التحديات ذات الصلة',evidence:'روابط الأدلة',analysis:'التحليل التفصيلي',lessons_learned:'الدروس المستفادة والتوصيات',use_case:'حالة الاستخدام (Use Case)',detection_engineering:'هندسة الكشف (Detection Engineering)',detection_rule_lang:'صيغة القاعدة (Sigma / KQL / SPL / YARA / AQL)',detection_rule:'قاعدة الكشف (Detection Rule)',attack:'أرقام التقنيات، بينهم فاصلة (T1059.001)',publish_at:'انشره في موعد معيّن',published:'منشور',title:'العنوان',slug:'رابط مختصر مختلف عن المعرّف',seo_title:'عنوان لنتائج جوجل',meta_description:'وصف لنتائج جوجل',body:'النص',summary:'الملخص',description:'الوصف',tags:'الوسوم، بينهم فاصلة',date:'التاريخ',url:'رابط (https)',status:'حالة القضية',
     timeline:'الخط الزمني',findings:'النتائج',root_cause:'السبب الجذري',links:'روابط ذات صلة',
     ts:'الوقت',label:'العنوان',addEntry:'+ حدث',addLink:'+ رابط',g_overview:'العنوان والملخص',g_lab:'بيئة المعمل',g_evidence:'الأدلة',g_timeline:'الخط الزمني',g_findings:'التحليل والنتائج',g_mitre:'تقنيات ATT&CK',g_detection:'قواعد الكشف',g_closing:'الدروس المستفادة',g_more:'خيارات إضافية',h_overview:'أول حاجة الزائر بيشوفها',h_timeline:'إيه اللي حصل وإمتى',h_findings:'اكتشفت إيه والسبب إيه',h_detection:'Sigma أو SPL أو KQL',h_evidence:'الملفات اللي اشتغلت عليها',h_mitre:'اختياري',h_lab:'اختياري',h_closing:'اختياري',h_more:'مش محتاجها غالبًا',moreCols:'تفاصيل أكتر',lab_environment:'بيئة المعمل (نظرة عامة)',lab_components:'مكونات المعمل',evidence_register:'سجل الأدلة',findings_list:'نتائج في كروت',mitre_mapping:'ربط التقنيات (ATT&CK mapping)',detections:'قواعد الكشف (Sigma / SPL / KQL)',addRow:'+ صف',addRule:'+ قاعدة كشف',host:'الجهاز (Host)',role:'الدور',os_tools:'النظام / الأدوات',notes:'ملاحظات',ref:'المرجع (EV-001)',name:'العنصر',type:'النوع',source:'المصدر',sha256:'SHA-256',acquired_at:'وقت الاستحواذ',severity:'الخطورة',evidence_ref:'مرجع الدليل',technique:'التقنية (T1059.001)',tactic:'التكتيك',observation:'الملاحظة',detection_ref:'مرجع القاعدة (DET-001)',rule_id:'معرّف القاعدة',data_sources:'مصادر البيانات / السجلات',sigma:'قاعدة Sigma',spl:'SPL (Splunk)',kql:'KQL (Sentinel / Defender)',other_lang:'اسم صيغة أخرى',other_rule:'قاعدة أخرى (YARA / Suricata / …)',false_positives:'الإيجابيات الكاذبة (False positives)',tuning:'الضبط (Tuning)',validation:'التحقق (كيف اختُبرت القاعدة)',tested:'اختُبرت',production:'إنتاج',visibility:'الظهور',private:'خاص (للأدمن فقط)',public:'عام (يظهر على الموقع)',open:'مفتوح',closed:'مغلق',draft:'مسودة',active:'نشط',wip:'قيد العمل',archived:'مؤرشف',
     info:'معلومة',low:'منخفضة',medium:'متوسطة',high:'عالية',critical:'حرجة',
     hiddenC:'مخفي (مؤرشف)',items:'عنصر'},
 en:{category:'Category',related_articles:'Related writeup IDs',related_challenges:'Related challenge IDs',evidence:'Evidence links',analysis:'Investigation & analysis',lessons_learned:'Lessons learned & recommendations',use_case:'Use Case (scenario & trigger)',detection_engineering:'Detection Engineering (telemetry, logic & tuning)',detection_rule_lang:'Detection Rule format (e.g. Sigma, KQL, SPL, YARA, AQL)',detection_rule:'Detection Rule (code)',attack:'MITRE ATT&CK IDs (comma-sep, e.g. T1059.001)',publish_at:'Publish at a set time',published:'Published',title:'Title',slug:'Custom short link',seo_title:'Title for Google',meta_description:'Description for Google',body:'Body',summary:'Summary',description:'Description',tags:'Tags (comma-sep)',date:'Date',url:'URL (https)',status:'Case status',
     timeline:'Timeline',findings:'Findings',root_cause:'Root cause',links:'Related links',
     ts:'Time',label:'Label',addEntry:'+ Entry',addLink:'+ Link',g_overview:'Title and summary',g_lab:'Lab environment',g_evidence:'Evidence',g_timeline:'Timeline',g_findings:'Analysis and findings',g_mitre:'ATT&CK techniques',g_detection:'Detection rules',g_closing:'Lessons learned',g_more:'More options',h_overview:'The first thing visitors see',h_timeline:'What happened and when',h_findings:'What you found and why it happened',h_detection:'Sigma, SPL or KQL',h_evidence:'The files you worked on',h_mitre:'Optional',h_lab:'Optional',h_closing:'Optional',h_more:'Rarely needed',moreCols:'More details',lab_environment:'Lab environment (overview)',lab_components:'Lab components',evidence_register:'Evidence register',findings_list:'Findings as cards',mitre_mapping:'ATT&CK mapping',detections:'Detection rules (Sigma / SPL / KQL)',addRow:'+ Row',addRule:'+ Detection rule',host:'Host',role:'Role',os_tools:'OS / tools',notes:'Notes',ref:'Ref (EV-001)',name:'Item',type:'Type',source:'Source',sha256:'SHA-256',acquired_at:'Acquired at',severity:'Severity',evidence_ref:'Evidence ref',technique:'Technique (T1059.001)',tactic:'Tactic',observation:'Observation',detection_ref:'Detection ref (DET-001)',rule_id:'Rule ID',data_sources:'Data sources / logs',sigma:'Sigma rule',spl:'SPL (Splunk)',kql:'KQL (Sentinel / Defender)',other_lang:'Other format label',other_rule:'Other rule (YARA / Suricata / …)',false_positives:'False positives',tuning:'Tuning',validation:'Validation (how it was tested)',tested:'Tested',production:'Production',visibility:'Visibility',private:'Private (admin only)',public:'Public (shown on the site)',open:'Open',closed:'Closed',draft:'Draft',active:'Active',wip:'In progress',archived:'Archived',
     info:'Info',low:'Low',medium:'Medium',high:'High',critical:'Critical',
     hiddenC:'Hidden (archived)',items:'items'}
};
function l(k){var d=LBL[A.lang()];return d[k]||k}
function sevTone(sv){return sv==='critical'||sv==='high'?'err':sv==='medium'?'warn':sv==='production'||sv==='ok'?'ok':'info'}
window.TORCOL={
 run:function(CFG){
  A.boot().then(function(ok){
   if(!ok)return;
   var id=new URLSearchParams(location.search).get('id');
   if(id===null&&!/edit=1/.test(location.search)) listPage(CFG);
   else editPage(CFG,id);
  });
 }
};
function blank(CFG){
 var o={id:'',hidden:false};
 CFG.fields.forEach(function(f){
   if(f.t==='bi')o[f.k]={ar:'',en:''};
  else if(f.t==='tags')o[f.k]=[];
  else if(f.t==='entries'||f.t==='links'||f.t==='rows')o[f.k]=[];
  else if(f.t==='enum')o[f.k]=f.values[0];
  else if(f.t==='day')o[f.k]=A.today();
  else o[f.k]='';
 });
 return o;
}
function listPage(CFG){
 A.shell(CFG.nav,'<b>'+A.t(CFG.t)+'</b>',function(c){
  A.api('/admin/api/content').then(function(j){
   A.contentList(c,{kind:CFG.col,items:j.collections[CFG.col]||[],title:A.t(CFG.t),icon:CFG.icon,add:A.t('qInv'),addHref:CFG.col+'.html?edit=1',
    edit:function(it){return CFG.col+'.html?edit=1&id='+encodeURIComponent(it.id)},pkind:'investigation'});
  }).catch(function(){c.innerHTML='<div class="empty"><h3>'+A.t('errNet')+'</h3></div>'});
 });
}
function editPage(CFG,id){
 A.shell(CFG.nav,'<a href="'+CFG.col+'.html">'+A.t(CFG.t)+'</a> / <b>'+(id?A.esc(id):A.t('create'))+'</b>',function(c){
  var ar=A.lang()==='ar',migrated=false;
  function start(item){
   migrated=migrateLegacyRule(item);
   var isNew=!id,arOn=A.arabicEnabled(),steps=[];
   CFG.fields.forEach(function(f){if(f.t==='group')steps.push({g:f,html:''});else steps[steps.length-1].html+=fieldHtml(f,item)});
   var bar={state:isNew?'draft':A.stateOf('investigations',item),isNew:isNew,view:'../investigation-en.html?id='+encodeURIComponent((item.slug&&item.slug.en)||item.id),
    edit:function(x){return CFG.col+'.html?edit=1&id='+encodeURIComponent(x)},preview:function(x){return 'preview.html?kind=investigation&lang='+(arOn?A.lang():'en')+'&id='+encodeURIComponent(x)},
    ready:function(){return c.querySelector('[data-k=title][data-part=en]').value.trim()?'':(ar?'اكتب العنوان الأول.':'Write a title first.')},
    publish:function(){var m={'[data-k=visibility]':'public','[data-k=hidden]':false};if(c.querySelector('[data-k=status]').value==='draft')m['[data-k=status]']='closed';return A.setVals(m)},
    unpublish:function(){return A.setVals({'[data-k=visibility]':'private'})}};
   c.innerHTML=
   '<div class="page-head"><div class="page-head-main"><h1>'+A.esc(isNew?(ar?'تحقيق جديد':'New investigation'):((ar&&arOn&&item.title&&item.title.ar)||(item.title&&item.title.en)||item.id))+'</h1><span class="sub">'+(isNew?(ar?'اكتب العنوان والملخص واحفظ، وكمّل الباقي على مهلك. الموقع بالإنجليزي، فاكتب بالإنجليزي.':'Write the title and summary, save, and fill in the rest when you like.'):'')+'</span></div></div>'+
   '<div class="errlist" id="errs" role="alert"></div>'+
   '<div class="steps" data-pane="case">'+steps.map(function(s){
     var more=s.g.k==='g_more';
     return A.step('grp-'+s.g.k,l(s.g.k),l(s.g.k.replace(/^g_/,'h_')),
      (more&&isNew?'<div class="field"><label for="f-id">'+(ar?'معرّف الرابط (بيتكتب لوحده من العنوان)':'Link ID (written from the title)')+'</label><input class="input mono" dir="ltr" id="f-id"></div>':'')+s.html+
      (more?'<label class="check mt-3"><input type="checkbox" data-k="hidden"'+(item.hidden?' checked':'')+'> <span>'+l('hiddenC')+'</span></label>':''),!!s.g.open);
    }).join('')+'</div>'+A.pubBar(bar);
   bar.save=bind(c,item,CFG,id);
   A.bindPubBar(bar);
   if(isNew)A.autoId(c.querySelector('[data-k=title][data-part=en]'),document.getElementById('f-id'),'case');
   A.stepMarks(c);
   if(migrated)A.toast(ar?'اتنقلت قاعدة الكشف القديمة إلى «قواعد الكشف». اضغط حفظ للتأكيد.':'The old detection rule moved into "Detection rules". Press Save to keep it.','ok');
  }
  if(id){
   A.api('/admin/api/collection/'+CFG.col+'/'+encodeURIComponent(id)).then(function(r){
    if(r._code!==200){A.toast('not found','err');location.replace(CFG.col+'.html');return}
    start(r.item);
   });
  } else start(blank(CFG));
 });
}
function migrateLegacyRule(item){
 var code=String(item.detection_rule||'').trim();
 if(!code||(item.detections&&item.detections.length))return false;
 var lang=String(item.detection_rule_lang||'').trim(),lc=lang.toLowerCase();
 var row={rule_id:'DET-001',title:lang?(lang+' rule'):'Detection rule',status:'draft',severity:'medium',use_case:'',data_sources:'',sigma:'',spl:'',kql:'',other_lang:'',other_rule:'',false_positives:'',tuning:'',validation:'',attack:''};
 if(/sigma/.test(lc))row.sigma=item.detection_rule;
 else if(/spl|splunk/.test(lc))row.spl=item.detection_rule;
 else if(/kql|kusto|sentinel|defender/.test(lc))row.kql=item.detection_rule;
 else{row.other_lang=lang||'rule';row.other_rule=item.detection_rule}
 item.detections=[row];item.detection_rule='';item.detection_rule_lang='';
 return true;
}
function rowPreview(f,r){
 for(var i=0;i<f.cols.length;i++){var col=f.cols[i];if(col.t==='enum'||col.t==='code')continue;var v=String(r[col.k]||'').trim();if(v)return v.length>70?v.slice(0,70)+'…':v}
 return '';
}
function colHtml(col,r){
 var v=r[col.k]==null?'':r[col.k],lab='<span>'+A.esc(l(col.k))+'</span>';
 if(col.t==='enum')return '<label class="cell">'+lab+'<select class="input" data-p="'+col.k+'">'+col.values.map(function(x){return '<option value="'+A.esc(x)+'"'+(v===x?' selected':'')+'>'+A.esc(l(x)||'—')+'</option>'}).join('')+'</select></label>';
 if(col.t==='code')return '<label class="cell wide"><span class="code-box-head">'+lab+'<button type="button" class="btn sm ghost" data-cp-code="'+A.esc(col.k)+'">'+(A.lang()==='ar'?'نسخ':'Copy')+'</button></span><textarea class="input mono" dir="ltr" rows="8" data-p="'+col.k+'" spellcheck="false">'+A.esc(v)+'</textarea></label>';
 if(col.t==='text')return '<label class="cell wide">'+lab+'<textarea class="input" dir="ltr" rows="3" data-p="'+col.k+'">'+A.esc(v)+'</textarea></label>';
 var ph=col.t==='url'?'https://…':col.t==='attack'?'T1059.001':col.t==='attacklist'?'T1059.001, T1003':col.t==='sha256'?'64 hex characters':'';
 var mono=(col.t==='url'||col.t==='sha256'||col.t==='attack'||col.t==='attacklist')?' mono':'';
 return '<label class="cell">'+lab+'<input class="input'+mono+'" dir="ltr" data-p="'+col.k+'" value="'+A.esc(v)+'" placeholder="'+ph+'"></label>';
}
function fieldHtml(f,item){
 var v=item[f.k];
 if(f.hide)return '<input type="hidden" data-k="'+f.k+'" value="'+A.esc(v||f.values[0])+'">';
 if(f.t==='when')return '<div class="field" style="max-width:320px"><label>'+l(f.k)+'</label>'+A.whenField('data-k="'+f.k+'"',v)+'</div>';
 if(f.t==='day')return '<div class="field" style="max-width:320px"><label>'+l(f.k)+'</label>'+A.dayField('data-k="'+f.k+'"',v)+'</div>';
 if(f.t==='bi'&&f.max<=300)return '<div class="field"><label>'+l(f.k)+'</label><div class="row2"><input class="input ar-only" data-k="'+f.k+'" data-part="ar" placeholder="العربية" value="'+A.esc(v&&v.ar||'')+'"><input class="input" dir="ltr" data-k="'+f.k+'" data-part="en" value="'+A.esc(v&&v.en||'')+'"></div></div>';
 if(f.t==='rows')return '<div class="field"><label>'+l(f.k)+'</label><div data-rows="'+f.k+'"></div><button class="btn ghost sm" type="button" data-add-row="'+f.k+'">'+l(f.k==='detections'?'addRule':'addRow')+'</button></div>';
 if(f.t==='bi')return '<div class="field"><label>'+l(f.k)+'</label><div class="row2">'+
  '<textarea class="input ar-only" rows="'+(f.max&&f.max<=4000?3:6)+'" data-k="'+f.k+'" data-part="ar" placeholder="العربية">'+A.esc(v&&v.ar||'')+'</textarea>'+
  '<textarea class="input" dir="ltr" rows="'+(f.max&&f.max<=4000?3:6)+'" data-k="'+f.k+'" data-part="en">'+A.esc(v&&v.en||'')+'</textarea></div></div>';
 if(f.t==='code')return '<div class="field"><label>'+l(f.k)+'</label><textarea class="input mono" dir="ltr" rows="10" data-k="'+f.k+'" placeholder="title: Suspicious Activity\nstatus: experimental\ndetection:\n  selection: ...">'+A.esc(v||'')+'</textarea></div>';
 if(f.t==='enum')return '<div class="field" style="max-width:280px"><label>'+l(f.k)+'</label><select class="input" data-k="'+f.k+'">'+f.values.map(function(x){return '<option value="'+x+'"'+(v===x?' selected':'')+'>'+l(x)+'</option>'}).join('')+'</select></div>';
 if(f.t==='tags')return '<div class="field"><label>'+l(f.k)+'</label><input class="input" data-k="'+f.k+'" value="'+A.esc((v||[]).join(', '))+'"></div>';
 if(f.t==='url')return '<div class="field"><label>'+l(f.k)+'</label><input class="input mono" dir="ltr" data-k="'+f.k+'" value="'+A.esc(v||'')+'" placeholder="https://…"></div>';
 if(f.t==='entries')return '<div class="field"><label>'+l('timeline')+'</label><div data-entries="'+f.k+'"></div><button type="button" class="btn ghost sm" data-add-entry="'+f.k+'">'+l('addEntry')+'</button></div>';
 if(f.t==='links')return '<div class="field"><label>'+l(f.k)+'</label><div data-links="'+f.k+'"></div><button type="button" class="btn ghost sm" data-add-link="'+f.k+'">'+l('addLink')+'</button></div>';
 return '<div class="field" style="max-width:280px"><label>'+l(f.k)+'</label><input class="input" data-k="'+f.k+'" value="'+A.esc(v||'')+'"></div>';
}
function rowBadges(r){
 var b='';
 if(r.status)b+=' '+A.badge(l(r.status),sevTone(r.status));
 if(r.severity)b+=' '+A.badge(l(r.severity),sevTone(r.severity));
 return b;
}
function bind(c,item,CFG,id){
 function paintEntries(key){
  var w=c.querySelector('[data-entries="'+key+'"]');w.innerHTML='';
  (item[key]||[]).forEach(function(e,i){
   var row=document.createElement('div');row.className='sec-row';
   row.innerHTML='<div class="head"><span class="num">'+(i+1)+'</span><input class="input mono" dir="ltr" style="max-width:180px" data-p="ts" value="'+A.esc(e.ts||'')+'" placeholder="2026-01-01 00:00"><span style="flex:1"></span>'+
    '<button type="button" class="btn sm ghost" data-up>↑</button><button type="button" class="btn sm ghost" data-dn>↓</button><button type="button" class="btn sm danger" data-del>×</button></div>'+
    '<div class="row2"><textarea class="input ar-only" rows="2" data-p="ar" placeholder="العربية">'+A.esc(e.ar||'')+'</textarea><textarea class="input" dir="ltr" rows="2" data-p="en" placeholder="English">'+A.esc(e.en||'')+'</textarea></div>';
   row.querySelectorAll('[data-p]').forEach(function(inp){inp.oninput=function(){e[inp.dataset.p]=inp.value}});
   row.querySelector('[data-del]').onclick=function(){item[key].splice(i,1);paintEntries(key)};
   row.querySelector('[data-up]').onclick=function(){if(i>0){item[key].splice(i-1,0,item[key].splice(i,1)[0]);paintEntries(key)}};
   row.querySelector('[data-dn]').onclick=function(){if(i<item[key].length-1){item[key].splice(i+1,0,item[key].splice(i,1)[0]);paintEntries(key)}};
   w.appendChild(row);
  });
 }
 function paintLinks(key){
  var w=c.querySelector('[data-links="'+key+'"]');w.innerHTML='';
  (item[key]||[]).forEach(function(lnk,i){
   var row=document.createElement('div');row.style.cssText='display:grid;grid-template-columns:1fr 1.6fr auto;gap:10px;margin-bottom:10px';
   row.innerHTML='<input class="input" data-p="label" value="'+A.esc(lnk.label||'')+'" placeholder="'+l('label')+'"><input class="input mono" dir="ltr" data-p="url" value="'+A.esc(lnk.url||'')+'" placeholder="https://…"><button type="button" class="btn sm danger">×</button>';
   row.querySelectorAll('[data-p]').forEach(function(inp){inp.oninput=function(){lnk[inp.dataset.p]=inp.value}});
   row.querySelector('button').onclick=function(){item[key].splice(i,1);paintLinks(key)};
   w.appendChild(row);
  });
 }
 function paintRows(f){
  var key=f.k,w=c.querySelector('[data-rows="'+key+'"]');w.innerHTML='';
  (item[key]||[]).forEach(function(r,i){
   var row=document.createElement('div');row.className='sec-row';
   row.innerHTML='<div class="head"><span class="num">'+(i+1)+'</span><b class="rtitle">'+A.esc(rowPreview(f,r))+'</b><span class="rbadges">'+rowBadges(r)+'</span><span style="flex:1"></span>'+
    '<button class="btn sm ghost" data-up type="button">↑</button><button class="btn sm ghost" data-dn type="button">↓</button><button class="btn sm danger" data-del type="button">×</button></div>'+
    '<div class="rowgrid">'+f.cols.filter(function(x){return !x.more}).map(function(col){return colHtml(col,r)}).join('')+
     (f.cols.some(function(x){return x.more})?'<details class="more-f wide"><summary>'+l('moreCols')+'</summary><div class="rowgrid">'+f.cols.filter(function(x){return x.more}).map(function(col){return colHtml(col,r)}).join('')+'</div></details>':'')+'</div>';
   row.querySelectorAll('[data-p]').forEach(function(inp){
    var h=function(){r[inp.dataset.p]=inp.value;var t=row.querySelector('.rtitle');if(t)t.textContent=rowPreview(f,r);var b=row.querySelector('.rbadges');if(b)b.innerHTML=rowBadges(r)};
    inp.addEventListener('input',h);inp.addEventListener('change',h);
   });
   row.querySelectorAll('[data-cp-code]').forEach(function(cb){
    cb.onclick=function(ev){ev.preventDefault();var ta=row.querySelector('textarea[data-p="'+cb.dataset.cpCode+'"]');if(ta&&navigator.clipboard){navigator.clipboard.writeText(ta.value);A.toast((A.lang()==='ar'?'تم نسخ الكود':'Code copied'),'ok')}};
   });
   row.querySelector('[data-del]').onclick=function(){item[key].splice(i,1);paintRows(f)};
   row.querySelector('[data-up]').onclick=function(){if(i>0){item[key].splice(i-1,0,item[key].splice(i,1)[0]);paintRows(f)}};
   row.querySelector('[data-dn]').onclick=function(){if(i<item[key].length-1){item[key].splice(i+1,0,item[key].splice(i,1)[0]);paintRows(f)}};
   w.appendChild(row);
  });
 }
 CFG.fields.forEach(function(f){
  if(f.t==='rows'){paintRows(f);c.querySelector('[data-add-row="'+f.k+'"]').onclick=function(){var r={};f.cols.forEach(function(col){r[col.k]=col.t==='enum'?col.values[0]:''});var n=String((item[f.k]||[]).length+1).padStart(3,'0');if(f.k==='detections')r.rule_id='DET-'+n;if(f.k==='evidence_register')r.ref='EV-'+n;(item[f.k]=item[f.k]||[]).push(r);paintRows(f)}}
  if(f.t==='entries'){paintEntries(f.k);c.querySelector('[data-add-entry="'+f.k+'"]').onclick=function(){item[f.k].push({ts:'',ar:'',en:''});paintEntries(f.k)}}
  if(f.t==='links'){paintLinks(f.k);c.querySelector('[data-add-link="'+f.k+'"]').onclick=function(){item[f.k].push({label:'',url:''});paintLinks(f.k)}}
 });
 return function(done){
  A.showErrs();
  var out=JSON.parse(JSON.stringify(item));
  c.querySelectorAll('[data-k]').forEach(function(inp){
   var k=inp.dataset.k;
   if(inp.type==='checkbox'){out[k]=inp.checked;return}
   if(inp.dataset.part){out[k]=out[k]||{};out[k][inp.dataset.part]=inp.value;return}
   if(CFG.fields.filter(function(f){return f.k===k&&f.t==='tags'}).length){out[k]=inp.value.split(',').map(function(x){return x.trim()}).filter(Boolean);return}
   out[k]=inp.value;
  });
  if(!id){var fid=document.getElementById('f-id');if(fid)out.id=fid.value.trim()}
  (id?A.api('/admin/api/collection/'+CFG.col+'/'+encodeURIComponent(id),{method:'PUT',body:out}):A.createWithId('/admin/api/collection/'+CFG.col,out,document.getElementById('f-id'))).then(function(r){
   if(r._code===200)done(id||r.id);else{A.showErrs(r);done()}
  }).catch(function(){A.toast(A.t('errNet'),'err');done()});
 };
}
})();
