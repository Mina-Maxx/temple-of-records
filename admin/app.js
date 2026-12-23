/* Temple Admin — shared shell. Bilingual AR/EN, session guard, CSRF-aware fetch, accessible widgets. */
(function(){
'use strict';
var LS='tor_admin_';
var dict={
 ar:{
  brand:'إدارة المعبد',brandSub:'The Temple of Records',
  gMain:'مساحة العمل',gContent:'مكتبة المحتوى',gPlatform:'المنصة',gSystem:'النظام',
  nDash:'الرئيسية',nInv:'التحقيقات',nChallenges:'التحديات',
  nArticles:'الرايتبس',nEvidence:'ملفات الأدلة',nMedia:'الصور',nCats:'التصنيفات والوسوم',
  nSubs:'المحاولات والحلول',nFlags:'إعداد الفلاجات',nPlayers:'اللاعبون',
  nAudit:'سجل التدقيق',nSettings:'الإعدادات',
  logout:'خروج',viewSite:'عرض الموقع',gSearch:'بحث شامل…',noRes:'لا نتائج',qCreate:'جديد',gMore:'أدوات إضافية',more:'المزيد',untitled:'بدون عنوان',
  qInv:'تحقيق جديد',qChal:'تحدٍّ جديد',qArt:'رايتب جديد',qMedia:'رفع وسائط',qSubs:'مراجعة المحاولات',
  notifT:'آخر الأنشطة',logoutQ:'تسجيل الخروج؟',logoutB:'ستنتهي جلستك الحالية على هذا الجهاز.',
  sessEnd:'انتهت الجلسة',sessEndB:'سجّل الدخول مرة أخرى للمتابعة. لم يُحفظ أي تعديل غير محفوظ.',
  sessWarn:'ستنتهي جلستك قريبًا',sessWarnB:'عمر الجلسة ثابت ١٢ ساعة ولا يتجدد تلقائيًا. احفظ عملك قبل إعادة الدخول.',
  unsavedWarn:'لديك تعديلات غير محفوظة.',
  fixedSess:'جلسة ثابتة (١٢ ساعة)',
  lang:'العربية',skipMain:'تخطي إلى المحتوى',
  loading:'جارٍ التحميل…',errNet:'تعذّر الاتصال بالخادم. تأكد من الاتصال وحاول مرة أخرى.',tooMany:'محاولات كثيرة. انتظر دقيقة وحاول مرة أخرى.',stHidden:'مخفي',
  demoNote:'تحديات تجريبية مفعّلة',soon:'قريبًا',save:'حفظ',cancel:'إلغاء',edit:'تحرير',create:'إنشاء',
  del:'حذف',search:'بحث…',actions:'إجراءات',empty:'لا عناصر بعد',emptySub:'ابدأ بإنشاء أول عنصر.',
  sChal:'التحديات',sArt:'الرايتبس',sInv:'التحقيقات',sSolves:'حلول مسجّلة',sSubs:'محاولات (١٤ يومًا)',sPlayers:'اللاعبون',sAvail:'متاح الآن',
  dashWelcome:'نظرة عامة حية على التحديات والتحقيقات والمنصة.',recentAct:'آخر نشاط',health:'حالة النظام',
  sampleData:'تُدار المحتويات والعيّنات التجريبية هنا وتُحدَّث فورًا على الخادم.',
  confirm:'تأكيد',confirmDel:'هذا الإجراء لا يمكن التراجع عنه. متابعة؟',
  saved:'تم الحفظ',updated:'تم التحديث',created:'تم الإنشاء',failed:'فشل العملية',
  login:'دخول',username:'اسم المستخدم',password:'كلمة المرور',setupTitle:'إعداد أولي — إنشاء حساب الأدمن',
  setupSub:'يحدث مرة واحدة، ومن هذا الجهاز فقط (localhost).',loginSub:'تسجيل الدخول إلى لوحة إدارة المعبد.',
  forgot:'نسيت كلمة المرور؟ لا يوجد استرداد بالبريد في وضع العرض المحلي — استعن بوصول مباشر للخادم.',
  wrongCred:'بيانات الدخول غير صحيحة.',setupDone:'تم إنشاء الحساب — سجّل الدخول.',
  minPw:'١٠ أحرف على الأقل',
  thTitle:'العنوان',thStatus:'الحالة',thCat:'الفئة',thDiff:'الصعوبة',thSolves:'الحلول',thUpdated:'آخر تحديث',
  stAvail:'متاح',stPrep:'قيد التحضير',stArch:'مؤرشف',stDemo:'تجريبي',stPub:'منشور',stDraft:'مسودة',stSched:'مجدول',
  auditTs:'الوقت',auditActor:'الفاعل',auditAction:'الإجراء',auditEntity:'العنصر',auditRes:'النتيجة'
 },
 en:{
  brand:'Temple Admin',brandSub:'The Temple of Records',
  gMain:'Workspace',gContent:'Content Library',gPlatform:'Platform',gSystem:'System',
  nDash:'Home',nInv:'Investigations',nChallenges:'Challenges',
  nArticles:'Writeups',nEvidence:'Evidence files',nMedia:'Images',nCats:'Categories & Tags',
  nSubs:'Submissions',nFlags:'Flags',nPlayers:'Players',
  nAudit:'Audit Log',nSettings:'Settings',
  logout:'Log out',viewSite:'View site',gSearch:'Search everything…',noRes:'No results',qCreate:'New',gMore:'More tools',more:'More',untitled:'Untitled',
  qInv:'New investigation',qChal:'New challenge',qArt:'New writeup',qMedia:'Upload media',qSubs:'Review submissions',
  notifT:'Recent activity',logoutQ:'Log out?',logoutB:'Your session on this device will end.',
  sessEnd:'Session expired',sessEndB:'Sign in again to continue. Unsaved edits were not saved.',
  sessWarn:'Your session is about to expire',sessWarnB:'Sessions have a fixed 12-hour lifetime (no auto-renewal). Save your work before signing in again.',
  unsavedWarn:'You have unsaved changes.',
  fixedSess:'Fixed 12h session',
  lang:'English',skipMain:'Skip to main content',
  loading:'Loading…',errNet:'Could not reach the server. Check the connection and try again.',tooMany:'Too many attempts. Wait a minute and try again.',stHidden:'Hidden',
  demoNote:'Sample challenges present',soon:'Soon',save:'Save',cancel:'Cancel',edit:'Edit',create:'Create',
  del:'Delete',search:'Search…',actions:'Actions',empty:'Nothing here yet',emptySub:'Create the first item to get started.',
  sChal:'Challenges',sArt:'Writeups',sInv:'Investigations',sSolves:'Recorded solves',sSubs:'Submissions',sPlayers:'Players',sAvail:'Available now',
  dashWelcome:'Live overview of investigations, challenges, writeups, and system health.',recentAct:'Recent activity',health:'System status',
  sampleData:'Manage records directly on the runtime store; sample items are tagged when present.',
  confirm:'Confirm',confirmDel:'This cannot be undone. Continue?',
  saved:'Saved',updated:'Updated',created:'Created',failed:'Operation failed',
  login:'Sign in',username:'Username',password:'Password',setupTitle:'First-time setup — create the admin account',
  setupSub:'Happens once, from this machine only (localhost).',loginSub:'Sign in to the Temple of Records administration.',
  forgot:'Forgot the password? There is no email recovery in local mode — direct server access is required.',
  wrongCred:'Invalid credentials.',setupDone:'Account created — sign in.',
  minPw:'At least 10 characters',
  thTitle:'Title',thStatus:'Status',thCat:'Category',thDiff:'Difficulty',thSolves:'Solves',thUpdated:'Updated',
  stAvail:'Available',stPrep:'Soon',stArch:'Archived',stDemo:'Demo',stPub:'Published',stDraft:'Draft',stSched:'Scheduled',
  auditTs:'Time',auditActor:'Actor',auditAction:'Action',auditEntity:'Entity',auditRes:'Result'
 }
};

function lang(){var l='';try{l=localStorage.getItem(LS+'lang')}catch(e){}return l==='en'?'en':'ar'}
function setLang(l){try{localStorage.setItem(LS+'lang',l)}catch(e){}location.reload()}
function t(k){var d=dict[lang()];return d[k]!==undefined?d[k]:k}
var CSRF=null,ME=null,sessionExpiry=Date.now()+12*3600*1000;

function api(path,opt){
 opt=opt||{};opt.headers=opt.headers||{};
 if(opt.body&&typeof opt.body!=='string'){opt.body=JSON.stringify(opt.body);opt.headers['Content-Type']='application/json'}
 if(CSRF&&opt.method&&opt.method!=='GET')opt.headers['x-csrf-token']=CSRF;
 return fetch(path,opt).then(function(r){
  if(r.status===401&&location.pathname.indexOf('/admin/login')===-1){sessionEnded();throw{auth:true}}
  return r.json().then(function(j){
   j._code=r.status;
   if(r.ok&&opt.method&&opt.method!=='GET'){window.dispatchEvent(new CustomEvent('tor:saved',{detail:path}))}
   return j;
  });
 });
}

var _ended=false;
function sessionEnded(){
 if(_ended)return;_ended=true;
 try{modal({locked:true,title:t('sessEnd'),body:t('sessEndB'),confirmLabel:t('login'),onConfirm:function(){location.replace('/admin/login.html')}})}catch(e){location.replace('/admin/login.html')}
}

function boot(){
 return api('/admin/api/me').then(function(j){
  if(j._code!==200){location.replace('/admin/login.html');return null}
  ME={username:j.username,arabic_enabled:j.arabic_enabled===true};
  CSRF=j.csrf;
  if(j.expiresAt)sessionExpiry=Date.parse(j.expiresAt);
  if(document.body)document.body.classList.toggle('en-only',!ME.arabic_enabled);
  return j;
 }).catch(function(e){if(!e||!e.auth)toast(t('errNet'),'err');return null});
}

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

function toast(msg,kind){
 var w=document.querySelector('.toasts');
 if(!w){w=document.createElement('div');w.className='toasts';w.setAttribute('role','status');w.setAttribute('aria-live','polite');w.setAttribute('aria-atomic','true');document.body.appendChild(w)}
 var el=document.createElement('div');el.className='toast '+(kind||'');el.textContent=msg;w.appendChild(el);
 setTimeout(function(){el.style.opacity='0';el.style.transition='opacity .3s';setTimeout(function(){el.remove()},350)},3600);
}

function modal(opts){
 var prev=document.activeElement;
 var sc=document.createElement('div');sc.className='modal-scrim on';
 sc.innerHTML='<div class="modal" role="dialog" aria-modal="true" aria-labelledby="m-ttl"><h3 id="m-ttl">'+esc(opts.title)+'</h3>'+(opts.html?'<div class="modal-html">'+opts.body+'</div>':'<p>'+esc(opts.body)+'</p>')+
  '<div class="row">'+(opts.locked?'':'<button type="button" class="btn ghost" data-x>'+t('cancel')+'</button>')+
  '<button type="button" class="btn '+(opts.danger?'danger':'primary')+'" data-ok>'+esc(opts.confirmLabel||t('confirm'))+'</button></div></div>';
 document.body.appendChild(sc);
 var dlg=sc.querySelector('.modal');
 var focusable=function(){return [...dlg.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]};
 function close(){
  document.removeEventListener('keydown',onKey);
  sc.remove();
  if(prev&&typeof prev.focus==='function'&&document.contains(prev))prev.focus();
 }
 function onKey(e){
  if(e.key==='Escape'){e.preventDefault();if(!opts.locked)close();return}
  if(e.key==='Tab'){
   var fs=focusable();if(!fs.length)return;
   var first=fs[0],last=fs[fs.length-1];
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
 }
 document.addEventListener('keydown',onKey);
 var xb=sc.querySelector('[data-x]');if(xb)xb.onclick=close;
 sc.addEventListener('click',function(e){if(e.target===sc&&!opts.locked)close()});
 sc.querySelector('[data-ok]').onclick=function(){var b=this;b.disabled=true;opts.onConfirm(function(){close()})};
 var initial=focusable()[0];
 if(initial)initial.focus();
}

var ICONS={
 dash:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
 flag:'<path d="M5 3v18M5 4h13l-2.5 4L18 12H5"/>',
 doc:'<path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M14 2v6h5"/>',
 box:'<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3.3 8.5L12 13l8.7-4.5M12 13v9"/>',
 key:'<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2L20 3m-4 1l3 3m-6 0l3 3"/>',
 send:'<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M17.5 14.5a6.5 6.5 0 0 1 4 5.5"/>',
 book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
 grid:'<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
 tags:'<path d="M20.6 13.4L13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>',
 img:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5-9 9"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.09a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55h.09a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1z"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
 out:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
 ext:'<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 eye:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'
};
// Rendered 3D objects used for navigation and empty places; small controls keep the line icons.
var ART={dash:'eye',search:'magnifier',flag:'anubis',doc:'tablet',box:'chest',img:'picture',tags:'tag',send:'scroll',key:'key',users:'senet',list:'hourglass',gear:'gear'};
function art(n,s){return ART[n]?'<img class="art" src="../assets/obj-'+ART[n]+'-still.webp" alt="" width="'+(s||30)+'" height="'+(s||30)+'">':icon(n,s)}
function icon(n,s){return '<svg width="'+(s||17)+'" height="'+(s||17)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[n]+'</svg>'}

// The six places used every time; everything else is folded under "More tools".
var NAV=[
 {id:'dashboard',href:'index.html',icon:'dash',t:'nDash'},
 {id:'inv',href:'investigations.html',icon:'search',t:'nInv'},
 {id:'articles',href:'articles.html',icon:'doc',t:'nArticles'},
 {id:'challenges',href:'challenges.html',icon:'flag',t:'nChallenges'},
 {id:'media',href:'media.html',icon:'img',t:'nMedia'},
 {id:'settings',href:'settings.html',icon:'gear',t:'nSettings'}
];
var NAV_MORE=[
 {id:'subs',href:'submissions.html',icon:'send',t:'nSubs'},
 {id:'players',href:'players.html',icon:'users',t:'nPlayers'},
 {id:'flags',href:'flags.html',icon:'key',t:'nFlags'},
 {id:'evidence',href:'evidence.html',icon:'box',t:'nEvidence'},
 {id:'cats',href:'categories.html',icon:'tags',t:'nCats'},
 {id:'audit',href:'audit.html',icon:'list',t:'nAudit'}
];

function shell(active,crumb,cb){
 try{localStorage.removeItem('tor_side')}catch(e){}
 var L=lang();
 document.documentElement.lang=L;document.documentElement.dir=L==='ar'?'rtl':'ltr';
 document.body.classList.toggle('en',L==='en');
 function navLink(it){return '<a href="'+it.href+'"'+(it.id===active?' class="on" aria-current="page"':'')+'>'+art(it.icon,30)+'<span>'+esc(t(it.t))+'</span></a>'}
 var nav=NAV.map(navLink).join('')+
  '<details class="nav-more"'+(NAV_MORE.some(function(it){return it.id===active})?' open':'')+'><summary>'+esc(t('gMore'))+'</summary>'+NAV_MORE.map(navLink).join('')+'</details>';
 var expTxt=fmtTs(new Date(sessionExpiry).toISOString());
 document.body.innerHTML=
 '<a class="skip-link" href="#content">'+esc(t('skipMain'))+'</a>'+
 '<div class="scrim" id="scrim"></div><div class="app">'+
 '<aside class="side" id="side" aria-label="'+esc(t('brand'))+'">'+
  '<div class="side-brand"><span class="mark">'+art('dash',44)+'</span><span><b>'+esc(t('brand'))+'</b><span>'+esc(t('brandSub'))+'</span></span></div>'+
  '<div class="side-frieze" aria-hidden="true"></div>'+
  '<nav class="side-nav" aria-label="main">'+nav+'</nav>'+
 '</aside>'+
 '<div class="main"><header class="topbar">'+
  '<button type="button" class="icon-btn burger" id="burger" aria-label="Menu" aria-expanded="false" aria-controls="side">'+icon('menu')+'</button>'+
  '<div class="crumbs">'+crumb+'</div><div class="sp"></div>'+
  '<div class="gsearch"><input id="gs" type="search" autocomplete="off" placeholder="'+esc(t('gSearch'))+'" aria-label="'+esc(t('gSearch'))+'"><div class="gs-res" id="gsr" hidden role="listbox"></div></div>'+
  '<div class="dd"><button type="button" class="btn primary sm" id="qc" aria-haspopup="menu" aria-expanded="false" aria-controls="qcm">+ '+esc(t('qCreate'))+'</button>'+
   '<div class="dd-menu" id="qcm" hidden role="menu">'+
    '<a role="menuitem" href="investigations.html?edit=1">'+esc(t('qInv'))+'</a>'+
    '<a role="menuitem" href="challenge-edit.html">'+esc(t('qChal'))+'</a>'+
    '<a role="menuitem" href="article-edit.html">'+esc(t('qArt'))+'</a>'+
   '</div></div>'+
  '<div class="top-actions">'+
   '<span class="lang-sw" role="group" aria-label="Language"><button type="button" class="'+(L==='ar'?'on':'')+'" data-lang="ar">ع</button><button type="button" class="'+(L==='en'?'on':'')+'" data-lang="en">EN</button></span>'+
   '<a class="btn ghost sm view-site" href="../index.html" target="_blank" rel="noopener" aria-label="'+esc(t('viewSite'))+'">'+icon('ext',14)+'<span>'+esc(t('viewSite'))+'</span></a>'+
   '<div class="dd"><button type="button" class="user-chip" id="profile" aria-haspopup="menu" aria-expanded="false" aria-controls="profile-menu" title="'+esc(t('nSettings'))+'"><span class="ava" aria-hidden="true">'+esc((ME&&ME.username||'?').slice(0,2).toUpperCase())+'</span><span>'+esc(ME&&ME.username||'')+'</span></button><div class="dd-menu" id="profile-menu" hidden role="menu"><a role="menuitem" href="settings.html">'+esc(t('nSettings'))+'</a><button type="button" role="menuitem" id="logout">'+esc(t('logout'))+'</button><div class="dim small dd-note">'+(L==='ar'?'الجلسة تنتهي ':'Session ends ')+esc(expTxt)+'</div></div></div>'+
  '</div>'+
 '</header><main class="content" id="content" tabindex="-1"><div class="skel" style="min-height:120px"></div><div class="skel"></div><div class="skel"></div></main></div></div>';

 document.querySelectorAll('[data-lang]').forEach(function(b){b.onclick=function(){setLang(b.dataset.lang)}});
 document.getElementById('logout').onclick=function(){modal({title:t('logoutQ'),body:t('logoutB'),confirmLabel:t('logout'),onConfirm:function(){api('/admin/api/logout',{method:'POST',body:{}}).finally(function(){location.replace('/admin/login.html')})}})};

 // Accessible dropdown menus + keyboard support
 function closeMenus(restoreBtn){
  document.querySelectorAll('.dd-menu').forEach(function(x){x.hidden=true});
  document.querySelectorAll('.dd > button[aria-expanded="true"]').forEach(function(b){b.setAttribute('aria-expanded','false');if(restoreBtn)b.focus()});
 }
 function dd(btnId,menuId,onOpen){
  var btn=document.getElementById(btnId),menu=document.getElementById(menuId);
  btn.onclick=function(e){
   e.stopPropagation();
   var open=menu.hidden;
   closeMenus(false);
   if(open){
    menu.hidden=false;btn.setAttribute('aria-expanded','true');
    if(onOpen)onOpen(menu);
    var first=menu.querySelector('a');
    if(first&&e.detail===0)first.focus();
   }
  };
  btn.addEventListener('keydown',function(e){
   if(e.key==='ArrowDown'){e.preventDefault();if(menu.hidden)btn.click();var first=menu.querySelector('a');if(first)first.focus()}
  });
  menu.addEventListener('keydown',function(e){
   var links=[...menu.querySelectorAll('a,button')];
   var ix=links.indexOf(document.activeElement);
   if(e.key==='ArrowDown'&&links.length){e.preventDefault();links[(ix+1)%links.length].focus()}
   else if(e.key==='ArrowUp'&&links.length){e.preventDefault();links[(ix-1+links.length)%links.length].focus()}
   else if(e.key==='Escape'){e.preventDefault();closeMenus(true)}
  });
 }
 dd('qc','qcm');
 dd('profile','profile-menu');
 document.addEventListener('click',function(){closeMenus(false)});

 // Global search
 var gs=document.getElementById('gs'),gsr=document.getElementById('gsr'),cache=null;
 var PAGES={challenges:'challenge-edit.html?id=',articles:'article-edit.html?id=',investigations:'investigations.html?edit=1&id=',categories:'categories.html?id='};
 gs.addEventListener('input',function(){
  var q=gs.value.trim().toLowerCase();if(!q){gsr.hidden=true;return}
  function show(){
   var arOn=!(ME&&ME.arabic_enabled===false);var out=[];
   Object.keys(cache).forEach(function(col){(cache[col]||[]).forEach(function(it){
    var display=it.title||it.name;
    var ti=arOn?(display&&typeof display==='object'?(display.ar||'')+' '+(display.en||''):((it.title_ar||'')+' '+(it.title_en||'')+' '+(it.title||it.name||''))):((display&&typeof display==='object'?display.en:'')||(it.title_en||it.name_en||''));
    if((ti+' '+(it.id||'')).toLowerCase().indexOf(q)>-1&&PAGES[col])
     out.push({col:col,id:it.id,ti:(arOn&&lang()==='ar'?(it.title_ar||(it.title&&it.title.ar)):(it.title_en||(it.title&&it.title.en)))||(display&&typeof display==='object'?(arOn?display[lang()]||display.en||display.ar:display.en):display)||it.id});
   })});
   gsr.innerHTML=out.slice(0,10).map(function(o){return '<a href="'+PAGES[o.col]+encodeURIComponent(o.id)+'"><span>'+esc(o.ti)+'</span><span class="dim small mono">'+esc(o.col)+'</span></a>'}).join('')||'<div class="dim small" style="padding:8px 12px">'+esc(t('noRes'))+'</div>';
   gsr.hidden=false;
  }
  if(cache)show();else api('/admin/api/content').then(function(j){cache=j.collections||{};show()}).catch(function(){});
 });
 gs.addEventListener('keydown',function(e){if(e.key==='Escape'){gsr.hidden=true;gs.blur()}});
 document.addEventListener('click',function(e){if(!gsr.contains(e.target)&&e.target!==gs)gsr.hidden=true});

 // Fixed 12h session expiry warning
 setInterval(function(){if(sessionExpiry-Date.now()<30*60000&&!window.__sw){window.__sw=1;toast(t('sessWarn')+' — '+t('sessWarnB'),'err')}},60000);

 // Unsaved-changes guard (preserves dirtyScopes & selectors)
 var dirty=false,cont=document.getElementById('content'),dirtyScopes=new Set();
 function editScope(el){if(location.pathname.includes('settings'))return el.closest('#site-config')?'site-settings':el.matches('[id^=seo-]')?'seo':el.matches('[id^=pw-]')?'password':'fixed';return 'content'}
 ['input','change'].forEach(function(kind){cont.addEventListener(kind,function(e){if(e.target.closest('[data-pane],#secs,#hints,#arts,.panel')&&/article-edit|challenge-edit|settings|investigations/.test(location.pathname)&&!e.target.matches('#q,[type=search]')){dirtyScopes.add(editScope(e.target));dirty=true}})});
 cont.addEventListener('click',function(e){if(e.target.closest('[data-del],[data-up],[data-dn],[data-hup],[data-hdn],#hints button,#arts button,#add-sec,#add-sol,#add-hint,#add-art,[data-add-kind],[data-add-entry],[data-add-link],[data-add-row]')&&/article-edit|challenge-edit|investigations/.test(location.pathname)){dirtyScopes.add('content');dirty=true}});
 window.addEventListener('tor:saved',function(e){var p=e.detail;if(location.pathname.includes('settings')){if(p.includes('/site-settings'))dirtyScopes.delete('site-settings');else if(p.includes('/content/fixed'))dirtyScopes.delete('fixed');else if(p.includes('/seo'))dirtyScopes.delete('seo');else if(p.includes('/password'))dirtyScopes.delete('password')}else if(/^\/admin\/api\/(articles|challenges)(\/[a-z0-9-]+)?$|^\/admin\/api\/collection\/[a-z]+(\/[a-z0-9-]+)?$/.test(p))dirtyScopes.clear();dirty=dirtyScopes.size>0});
 window.addEventListener('beforeunload',function(e){if(dirty){e.preventDefault();e.returnValue=t('unsavedWarn');return t('unsavedWarn')}});

 // Mobile off-canvas drawer (<1024px)
 var side=document.getElementById('side'),scrim=document.getElementById('scrim'),burger=document.getElementById('burger');
 function closeDrawer(restoreFocus){side.classList.remove('open');scrim.classList.remove('on');burger.setAttribute('aria-expanded','false');if(restoreFocus)burger.focus()}
 burger.onclick=function(){
  var open=!side.classList.contains('open');
  if(open){side.classList.add('open');scrim.classList.add('on');burger.setAttribute('aria-expanded','true')}
  else closeDrawer(true);
 };
 scrim.onclick=function(){closeDrawer(true)};
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&side.classList.contains('open'))closeDrawer(true)});

 new MutationObserver(function(){tieLabels(cont)}).observe(cont,{childList:true,subtree:true});
 cont.addEventListener('input',function(){stepMarks(cont)});cont.addEventListener('click',function(){setTimeout(function(){stepMarks(cont)},0)});
 cont.addEventListener('change',function(e){if(e.target.matches('[data-when]')){var d=new Date(e.target.value),h=e.target.nextElementSibling;h.value=e.target.value&&!isNaN(d)?d.toISOString():''}});
 var fl='';try{fl=sessionStorage.getItem('tor_flash')||'';sessionStorage.removeItem('tor_flash')}catch(e){}
 if(fl)toast(fl,'ok');
 cb(cont);
}

// Give every form control a name for screen readers: one control gets a real <label for>, language pairs get aria-label.
var labelSeq=0;
function tieLabels(root){
 root.querySelectorAll('.field,.fcol').forEach(function(f){
  var l=f.firstElementChild;if(!l||l.tagName!=='LABEL'||l.htmlFor||l.querySelector('input,select,textarea'))return;
  var cs=[].filter.call(f.querySelectorAll('input,select,textarea'),function(x){return x.type!=='checkbox'&&!x.id&&!x.getAttribute('aria-label')&&!x.closest('.sec-row,label')});
  if(!cs.length)return;
  if(cs.length===1){cs[0].id='lb-'+(++labelSeq);l.htmlFor=cs[0].id;return}
  cs.forEach(function(x){
   var inner=x.closest('.field'),il=inner&&inner!==f&&inner.firstElementChild;
   x.setAttribute('aria-label',l.textContent.trim()+' — '+((il&&il.tagName==='LABEL'&&il.textContent.trim())||x.placeholder||(x.dataset.part||'')));
  });
 });
 root.querySelectorAll('.tbl-wrap:not([tabindex])').forEach(function(w){w.tabIndex=0});   // wide tables can be scrolled with the keyboard
 root.querySelectorAll('.sec-row,.hint-row').forEach(function(r){r.querySelectorAll('input:not([type=checkbox]),select,textarea').forEach(function(x){
  if(!x.id&&!x.getAttribute('aria-label')&&!x.closest('label'))x.setAttribute('aria-label',x.placeholder||x.dataset.s||x.dataset.p||'');
 })});
 var names={'data-up':['نقل لأعلى','Move up'],'data-dn':['نقل لأسفل','Move down'],'data-hup':['نقل لأعلى','Move up'],'data-hdn':['نقل لأسفل','Move down']};
 Object.keys(names).forEach(function(k){root.querySelectorAll('['+k+']:not([aria-label])').forEach(function(b){b.setAttribute('aria-label',names[k][lang()==='ar'?0:1])})});
 root.querySelectorAll('button.danger:not([aria-label])').forEach(function(b){if(b.textContent.trim()==='×')b.setAttribute('aria-label',t('del'))});
}

// Validation messages arrive in Arabic or English from the server; show them in the dashboard language.
var ERR_EN=[['المعرّف (id) لازم حروف إنجليزية صغيرة وأرقام وشرطات','ID must use lowercase letters, numbers and dashes'],['نص طويل جدًا أو غير صالح','text is too long or invalid'],['صورة غير صالحة (assets/ أو صورة مرفوعة)','invalid image (use an assets/ path or an uploaded image)'],['الصورة غير صالحة','invalid image'],['حروف وأرقام وشرطات فقط','letters, numbers and dashes only'],['لازم https أو فاضي','must be an https link or empty'],['نوع قسم غير معروف','unknown block type'],['قسم غير صالح','invalid block'],['عنصر غير صالح','invalid item'],['عدد كبير جدًا (الحد 50)','too many items (max 50)'],['معرّف مكرر','duplicate ID'],['غير صالح','is invalid']];
var CODE={ar:{duplicate_id:'المعرّف أو الرابط المختصر مستخدم بالفعل.',duplicate_slug:'الرابط المختصر مستخدم بالفعل.',payload_too_large:'المحتوى أكبر من المسموح.',incorrect_current_password:'كلمة المرور الحالية غير صحيحة.',password_same_as_current:'اختر كلمة مرور مختلفة عن الحالية.',password_10_to_200_chars:'كلمة المرور من 10 إلى 200 حرف.',invalid_asset_path:'مسار الصورة لازم يبدأ بـ assets/ وينتهي بامتداد صورة.',https_required:'الرابط لازم يبدأ بـ https://',invalid_gold_colour:'اكتب اللون بصيغة ‎#D7B776.',invalid_base_url:'اكتب النطاق فقط، مثل https://example.com',rate_limited:'محاولات كثيرة. انتظر دقيقة وحاول مرة أخرى.',tag_not_found:'الوسم غير موجود.',not_found:'العنصر غير موجود.',invalid:'راجع الحقول المطلوبة.'},
 en:{duplicate_id:'That ID or slug is already in use.',duplicate_slug:'That slug is already in use.',payload_too_large:'The content is larger than allowed.',incorrect_current_password:'The current password is not correct.',password_same_as_current:'Choose a password different from the current one.',password_10_to_200_chars:'Passwords need 10 to 200 characters.',invalid_asset_path:'Image paths must start with assets/ and end with an image extension.',https_required:'Links must start with https://',invalid_gold_colour:'Write the colour like #D7B776.',invalid_base_url:'Write only the origin, for example https://example.com',rate_limited:'Too many attempts. Wait a minute and try again.',tag_not_found:'That tag was not found.',not_found:'That item was not found.',invalid:'Check the required fields.'}};
function errText(x){
 var s=String(x||'');
 if(CODE[lang()][s])return CODE[lang()][s];
 if(lang()==='en')ERR_EN.forEach(function(p){s=s.split(p[0]).join(p[1])});
 return s||t('failed');
}
function errOf(r){return (r&&r.details&&r.details.length)?r.details.map(errText).join(' · '):errText((r&&(r.detail||r.error))||'')}

// ---------- simple editing: folded steps, automatic IDs, one publish bar ----------
function flash(m){try{sessionStorage.setItem('tor_flash',m)}catch(e){}}
function slugify(x){return String(x||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,50).replace(/-+$/,'')}
// The ID follows the English title until someone types an ID by hand.
function autoId(titleEl,idEl,prefix){
 if(!titleEl||!idEl)return;
 var own=false;idEl.addEventListener('input',function(){own=!!idEl.value.trim()});
 titleEl.addEventListener('input',function(){if(!own)idEl.value=slugify(titleEl.value)||(titleEl.value.trim()?prefix+'-'+Date.now().toString(36):'')});
 idEl.isAuto=function(){return !own};
}
// Creates a record; an automatic ID that is taken gets -2, -3… instead of an error.
function createWithId(path,body,idEl){
 var base=body.id,n=1;
 function go(){return api(path,{method:'POST',body:body}).then(function(r){
  if(r._code!==200&&JSON.stringify([r.error,r.detail,r.details]).indexOf('duplicate_id')>-1&&idEl&&idEl.isAuto&&idEl.isAuto()&&n<20){body.id=base+'-'+(++n);return go()}
  return r;
 })}
 return go();
}
function step(id,title,hint,inner,open){
 return '<details class="panel step" id="'+id+'"'+(open?' open':'')+'><summary><span class="st-t"><b>'+esc(title)+'</b><small>'+esc(hint||'')+'</small></span><span class="st-s"></span></summary><div class="st-b">'+inner+'</div></details>';
}
function stepMarks(root){
 root.querySelectorAll('.step').forEach(function(d){
  var full=!!d.querySelector('.sec-row,.art-row,[data-flag-ok]')||[].some.call(d.querySelectorAll('.st-b input:not([type=checkbox]):not([type=date]):not([type=hidden]),.st-b textarea'),function(x){return x.value.trim()&&!x.closest('.ar-only')&&!x.matches('.ar-only')});
  var el=d.querySelector('.st-s');if(!el)return;
  var ar=lang()==='ar',tx=full?(ar?'مكتوب':'Filled'):(ar?'فاضي':'Empty');
  if(el.textContent!==tx){el.textContent=tx;el.classList.toggle('on',full)}
 });
}
function whenField(attr,v){   // a normal date picker; the server keeps its ISO value
 var d=v?new Date(v):null,loc='';
 if(d&&!isNaN(d))loc=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
 return '<input type="datetime-local" class="input" data-when value="'+loc+'"><input type="hidden" '+attr+' value="'+esc(v||'')+'">';
}
function dayField(attr,v){return '<input class="input" '+(!v||/^\d{4}-\d{2}-\d{2}$/.test(v)?'type="date"':'')+' dir="ltr" '+attr+' value="'+esc(v||'')+'">'}
function today(){var d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
// live | sched | draft | arch — the only four states the dashboard talks about.
function stateOf(kind,it){
 if(it.status==='archived'||it.availability==='archived')return 'arch';
 if(it.hidden)return kind==='challenges'?'draft':'arch';   // copies of challenges start hidden
 if(it.status==='draft'||(kind==='investigations'&&it.visibility!=='public'))return 'draft';
 if(it.publish_at&&Date.parse(it.publish_at)>Date.now())return 'sched';
 return it.sample?'demo':'live';
}
function stateBadge(st){return badge({live:t('stPub'),sched:t('stSched'),draft:t('stDraft'),arch:t('stArch'),demo:t('stDemo')}[st],{live:'ok',sched:'warn',draft:'info',arch:'dim',demo:'warn'}[st])}
// o: state, isNew, preview(id), view, save(done), publish(), unpublish()
function pubBar(o){
 var ar=lang()==='ar',live=o.state==='live'||o.state==='sched';
 var say={draft:ar?'مسودة: إنت بس اللي شايفها':'Draft: only you can see it',live:ar?'منشور على الموقع':'Published on the site',sched:ar?'هيتنشر في الموعد المحدد':'Will publish at the set time',arch:ar?'مؤرشف: مش ظاهر على الموقع':'Archived: not on the site',demo:ar?'تجريبي: مش ظاهر على الموقع':'Demo: not on the site'}[o.state];
 return '<div class="savebar on pubbar"><span class="pub-say">'+stateBadge(o.state)+' <span>'+esc(say)+'</span></span><span class="pub-gap"></span>'+
  (live?'<button type="button" class="btn ghost" id="unpub">'+(ar?'إخفاء من الموقع':'Take off the site')+'</button>':'')+
  (o.state==='live'?'<a class="btn ghost" href="'+esc(o.view)+'" target="_blank" rel="noopener">'+(ar?'فتح على الموقع':'Open on the site')+'</a>':'<button type="button" class="btn ghost" id="prev">'+(ar?'حفظ ومعاينة':'Save and preview')+'</button>')+
  '<button type="button" class="btn '+(live?'primary':'ghost')+'" id="save">'+(live?(ar?'حفظ التعديلات':'Save changes'):(ar?'حفظ':'Save'))+'</button>'+
  (live?'':'<button type="button" class="btn primary" id="pub">'+(ar?'نشر على الموقع':'Publish')+'</button>')+'</div>';
}
function bindPubBar(o){
 var ar=lang()==='ar',$=function(i){return document.getElementById(i)},busy=false;
 function run(w,after,undo){if(busy)return;busy=true;o.save(function(id){busy=false;if(!id){if(w)w.close();if(undo)undo();return}after(id)})}
 function stay(id,msg){flash(msg);location.replace(o.edit(id))}
 $('save').onclick=function(){run(null,function(id){if(o.isNew)stay(id,t('saved'));else toast(t('saved'),'ok')})};
 if($('prev'))$('prev').onclick=function(){var w=window.open('about:blank','_blank');run(w,function(id){if(w)w.location=new URL(o.preview(id),location.href).href;if(o.isNew)stay(id,t('saved'))})};
 if($('pub'))$('pub').onclick=function(){
  var miss=o.ready();if(miss){toast(miss,'err');return}
  modal({title:ar?'نشر على الموقع؟':'Publish to the site?',body:ar?'هيظهر لكل الزوار. تقدر تخفيه في أي وقت.':'Every visitor will see it. You can take it off at any time.',confirmLabel:ar?'نشر':'Publish',onConfirm:function(done){done();var undo=o.publish();run(null,function(id){stay(id,o.said||(ar?'اتنشر على الموقع':'Published'))},undo)}});
 };
 if($('unpub'))$('unpub').onclick=function(){var undo=o.unpublish();run(null,function(id){stay(id,ar?'اتخفى من الموقع وبقى مسودة':'Taken off the site; it is a draft again')},undo)};
}
function setVals(map){   // sets fields and returns a function that puts the old values back
 var old=Object.keys(map).map(function(q){var e=document.querySelector(q),b=e.type==='checkbox',v=b?e.checked:e.value;if(b)e.checked=map[q];else e.value=map[q];return function(){if(b)e.checked=v;else e.value=v}});
 return function(){old.forEach(function(f){f()})};
}
function openInvalid(){
 var bad=document.querySelector('textarea:invalid,input:invalid');if(!bad)return false;
 for(var d=bad.closest('details');d;d=d.parentElement.closest('details'))d.open=true;
 bad.reportValidity();return true;
}
function showErrs(r){
 var e=document.getElementById('errs');
 if(!r){e.className='errlist';return}
 e.innerHTML='<b>'+(lang()==='ar'?'ما اتحفظش. راجع:':'Not saved. Check:')+'</b><ul>'+(r.details||[r.detail||r.error]).map(function(d){return '<li>'+esc(errText(d))+'</li>'}).join('')+'</ul>';
 e.className='errlist on';window.scrollTo(0,0);
}
// Image picker: uploads from here too, and hides the automatic smaller copies of built-in pictures.
function isCopy(m,all){return !!m.builtin&&!m.overridden&&(/-768\.(webp|jpg)$/.test(m.name)||m.name==='favicon.svg'||(/\.webp$/.test(m.name)&&all.some(function(x){return x.name===m.name.replace(/webp$/,'jpg')})))}
function upload(file){
 return new Promise(function(ok,no){
  if(file.size>4*1048576)return no(lang()==='ar'?'الصورة أكبر من 4 ميجا.':'The image is larger than 4 MB.');
  var rd=new FileReader();rd.onerror=function(){no(t('failed'))};
  rd.onload=function(){
   var ext=(/\.[a-z0-9]+$/i.exec(file.name)||[''])[0].toLowerCase(),base=slugify(file.name.slice(0,file.name.length-ext.length))||'image',n=1;
   (function go(){api('/admin/api/media',{method:'POST',body:{name:base+(n>1?'-'+n:'')+ext,data_b64:String(rd.result).split(',')[1],replace:false}}).then(function(r){
    if(r._code===200)ok('assets/'+(r.name||base+(n>1?'-'+n:'')+ext));
    else if(r._code===409&&r.error==='exists'&&n<20){n++;go()}
    else no(errOf(r));
   }).catch(function(){no(t('errNet'))})})();
  };rd.readAsDataURL(file);
 });
}
function pickImage(cb){
 var ar=lang()==='ar';
 api('/admin/api/media').then(function(j){
  var all=j.media||[],imgs=all.filter(function(m){return m.kind==='image'&&!isCopy(m,all)}).sort(function(a,b){return (a.builtin?1:0)-(b.builtin?1:0)}),close;
  modal({title:ar?'اختار صورة':'Choose an image',html:true,confirmLabel:ar?'إغلاق':'Close',onConfirm:function(d){d()},
   body:'<label class="btn primary up-pick">'+(ar?'رفع صورة من جهازك':'Upload from your device')+'<input type="file" accept=".jpg,.jpeg,.png,.gif,.webp"></label><div class="mgrid">'+imgs.map(function(m){return '<button type="button" class="mcard" data-img="assets/'+esc(m.name)+'"><span class="pv"><img src="../assets/'+esc(m.name)+'" alt="" loading="lazy"></span><span class="meta"><span class="nm">'+esc(m.name)+'</span></span></button>'}).join('')+'</div>'});
  var box=[].pop.call([].slice.call(document.querySelectorAll('.modal')));
  close=function(v){cb(v);box.querySelector('[data-ok]').click()};
  box.querySelectorAll('[data-img]').forEach(function(b){b.onclick=function(){close(b.dataset.img)}});
  box.querySelector('input[type=file]').onchange=function(){var f=this.files[0];if(!f)return;upload(f).then(close,function(m){toast(m,'err')})};
 }).catch(function(){toast(t('errNet'),'err')});
}
function pickInto(q){pickImage(function(v){var i=typeof q==='string'?document.querySelector(q):q;i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))})}
var TYPES={ar:{heading:'عنوان',paragraph:'فقرة',list:'قائمة',code:'كود',callout:'تنبيه',quote:'اقتباس',image:'صورة',table:'جدول',link:'رابط',inline_code:'كود قصير',chips:'وسوم'},en:{heading:'Heading',paragraph:'Paragraph',list:'List',code:'Code',callout:'Callout',quote:'Quote',image:'Image',table:'Table',link:'Link',inline_code:'Short code',chips:'Chips'}};
function typeOptions(cur){var l=['paragraph','heading','code','image','list','callout','quote','table','link','inline_code'];if(l.indexOf(cur)<0)l.unshift(cur);return l.map(function(x){return '<option value="'+esc(x)+'"'+(x===cur?' selected':'')+'>'+esc(TYPES[lang()][x]||x)+'</option>'}).join('')}
// Turns pasted text (plain or Markdown) into content blocks.
function parseText(src){
 var out=[],lines=String(src).replace(/\r/g,'').split('\n'),i=0,m;
 function add(o){out.push(Object.assign({ar:'',en:''},o))}
 var cells=function(l){return l.trim().replace(/^\||\|$/g,'').split('|').map(function(c){return {ar:'',en:c.trim()}})};
 while(i<lines.length){
  var l=lines[i];
  if(!l.trim()){i++;continue}
  if((m=/^\s*(`{3,}|~{3,})\s*([\w+#.-]*)/.exec(l))){var buf=[],end=m[1];i++;while(i<lines.length&&lines[i].trim().indexOf(end)!==0)buf.push(lines[i++]);i++;add({type:'code',code:buf.join('\n'),label_ar:'',label_en:m[2]||''});continue}
  if((m=/^\s*#{1,6}\s+(.+?)\s*#*\s*$/.exec(l))){add({type:'heading',en:m[1]});i++;continue}
  if((m=/^\s*!\[([^\]]*)\]\((assets\/[^)\s]+)\)\s*$/.exec(l))){add({type:'image',src:m[2],alt_en:m[1],alt_ar:'',caption_en:'',caption_ar:''});i++;continue}
  if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)){i++;continue}
  if(/^\s*>/.test(l)){var q=[];while(i<lines.length&&/^\s*>/.test(lines[i]))q.push(lines[i++].replace(/^\s*>\s?/,''));add({type:'quote',en:q.join('\n').trim()});continue}
  var li=/^\s*(?:[-*+•]|(\d+)[.)])\s+(.+)$/;
  if((m=li.exec(l))){var ord=!!m[1],it=[];while(i<lines.length&&(m=li.exec(lines[i]))&&!!m[1]===ord){it.push({ar:'',en:m[2]});i++}add({type:'list',ordered:ord,items:it});continue}
  if(/^\s*\|.+\|\s*$/.test(l)&&/^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i+1]||'')&&/-/.test(lines[i+1]||'')){var h=cells(l),rows=[];i+=2;while(i<lines.length&&/^\s*\|/.test(lines[i]))rows.push(cells(lines[i++]));add({type:'table',headers:h,rows:rows});continue}
  var p=[];while(i<lines.length&&lines[i].trim()&&!/^\s*(#{1,6}\s|`{3}|~{3}|>|[-*+•]\s|\d+[.)]\s|\|.+\|\s*$|([-*_])(\s*\2){2,}\s*$)/.test(lines[i]))p.push(lines[i++].trim());
  if(!p.length)p.push(lines[i++].trim());
  add({type:'paragraph',en:p.join(' ')});
 }
 return out;
}

// One list for investigations, writeups and challenges: title, state, date, edit. The rest sits under "More".
function contentList(c,o){
 var ar=lang()==='ar',arOn=ME&&ME.arabic_enabled,q='',fSt='',items=o.items.slice().sort(function(a,b){return String(b.updated_at||b.date||'').localeCompare(String(a.updated_at||a.date||''))});
 function name(it){var ti=it.title&&typeof it.title==='object'?it.title:{ar:it.title_ar,en:it.title_en};return (ar&&arOn&&ti.ar)||ti.en||(arOn&&ti.ar)||it.id}
 items.forEach(function(it){it._st=stateOf(o.kind,it)});
 var have=['live','sched','draft','demo','arch'].filter(function(x){return items.some(function(it){return it._st===x})});
 var names={live:t('stPub'),sched:t('stSched'),draft:t('stDraft'),demo:t('stDemo'),arch:t('stArch')};
 c.innerHTML='<div class="page-head"><div class="page-head-main"><h1>'+esc(o.title)+'</h1></div><div class="acts"><a class="btn primary" href="'+o.addHref+'">+ '+esc(o.add)+'</a></div></div>'+
  (items.length>5||have.length>1?'<div class="frow">'+(items.length>5?'<input class="input searchbar" id="q" type="search" aria-label="'+esc(t('search'))+'" placeholder="'+esc(t('search'))+'">':'')+
   (have.length>1?'<div class="chips" role="group" aria-label="'+esc(t('thStatus'))+'"><button type="button" class="chip on" data-st="" aria-pressed="true">'+(ar?'الكل':'All')+' '+items.length+'</button>'+have.map(function(x){return '<button type="button" class="chip" data-st="'+x+'" aria-pressed="false">'+esc(names[x])+' '+items.filter(function(it){return it._st===x}).length+'</button>'}).join('')+'</div>':'')+'</div>':'')+
  '<div id="rows"></div>';
 function paint(){
  var v=items.filter(function(it){return (!fSt||it._st===fSt)&&(!q||(name(it)+' '+it.id+' '+(it.tags||[]).join(' ')).toLowerCase().indexOf(q)>-1)});
  document.getElementById('rows').innerHTML=v.length?'<ul class="clist">'+v.map(function(it){
   var id=esc(it.id),d=String(it.updated_at||it.date||'').slice(0,10);
   return '<li><a class="cl-main" href="'+o.edit(it)+'"><b>'+esc(name(it))+'</b><small>'+stateBadge(it._st)+(o.kind==='challenges'?' <span>'+(ar?'الحلول: ':'Solves: ')+(it.solves||0)+'</span>':'')+(d?' <span dir="ltr">'+esc(d)+'</span>':'')+'</small></a>'+
    '<a class="btn sm ghost" href="'+o.edit(it)+'" aria-label="'+esc(t('edit')+' — '+name(it))+'">'+t('edit')+'</a>'+
    '<details class="cl-more"><summary aria-label="'+esc(t('more')+' — '+name(it))+'">⋯</summary><div>'+
     '<a class="btn sm ghost" href="preview.html?kind='+o.pkind+'&amp;lang='+(arOn?lang():'en')+'&amp;id='+encodeURIComponent(it.id)+'" target="_blank" rel="noopener">'+(ar?'معاينة':'Preview')+'</a>'+
     (o.kind==='challenges'?'<button type="button" class="btn sm ghost" data-dup="'+id+'">'+(ar?'عمل نسخة':'Duplicate')+'</button>':'')+
     (it._st==='arch'?(o.kind==='challenges'?'<button type="button" class="btn sm ghost" data-arch="'+id+'">'+(ar?'استعادة':'Restore')+'</button>':''):'<button type="button" class="btn sm ghost" data-arch="'+id+'">'+(ar?'أرشفة':'Archive')+'</button>')+
     (o.kind==='challenges'?'<button type="button" class="btn sm danger" data-del="'+id+'">'+(ar?'حذف نهائي':'Delete forever')+'</button>':'')+
    '</div></details></li>';
  }).join('')+'</ul>':'<div class="empty"><div class="ic">'+icon(o.icon,22)+'</div><h2>'+(items.length?esc(t('noRes')):(ar?'لسه مفيش حاجة هنا':'Nothing here yet'))+'</h2>'+(items.length?'':'<p>'+(ar?'أول ما تنشر حاجة هنا، القسم هيظهر لوحده في قائمة الموقع.':'The section appears in the site menu as soon as you publish something here.')+'</p><a class="btn primary" href="'+o.addHref+'">+ '+esc(o.add)+'</a>')+'</div>';
  bindRows();
 }
 function ask(title,body,danger,label,call){modal({title:title,body:body,danger:danger,confirmLabel:label,onConfirm:function(done){call().then(function(r){done();if(r._code===200){flash(t('updated'));location.reload()}else toast(errOf(r),'err')}).catch(function(){done();toast(t('errNet'),'err')})}})}
 function get(id){return items.filter(function(x){return x.id===id})[0]}
 function bindRows(){
  c.querySelectorAll('[data-arch]').forEach(function(b){b.onclick=function(){
   var it=get(b.dataset.arch),back=it._st==='arch',path='/admin/api/'+(o.kind==='investigations'?'collection/investigations':o.kind)+'/'+encodeURIComponent(it.id);
   ask((back?(ar?'استعادة: ':'Restore: '):(ar?'أرشفة: ':'Archive: '))+name(it),back?(ar?'هيرجع زي ما كان قبل الأرشفة.':'It returns to how it was before archiving.'):(ar?'هيختفي من الموقع ويفضل محفوظ عندك.':'It leaves the site and stays saved here.'),false,back?(ar?'استعادة':'Restore'):(ar?'أرشفة':'Archive'),function(){
    return o.kind==='challenges'?api(path+'/archive',{method:'POST',body:{archived:!back}}):api(path,{method:'DELETE'});
   });
  }});
  c.querySelectorAll('[data-dup]').forEach(function(b){b.onclick=function(){var it=get(b.dataset.dup);ask((ar?'عمل نسخة: ':'Duplicate: ')+name(it),ar?'النسخة بتبدأ مسودة ومن غير الفلاج.':'The copy starts as a draft, without the flag.',false,ar?'عمل نسخة':'Duplicate',function(){return api('/admin/api/challenges/'+encodeURIComponent(it.id)+'/duplicate',{method:'POST'})})}});
  c.querySelectorAll('[data-del]').forEach(function(b){b.onclick=function(){var it=get(b.dataset.del);ask((ar?'حذف نهائي: ':'Delete forever: ')+name(it),ar?'التحدي وفلاجه هيتمسحوا ومش هترجع فيها. لو مش متأكد استخدم الأرشفة.':'The challenge and its flag are erased and cannot be recovered. Archive it if unsure.',true,ar?'حذف نهائي':'Delete forever',function(){return api('/admin/api/challenges/'+encodeURIComponent(it.id),{method:'DELETE'})})}});
 }
 var qe=document.getElementById('q');if(qe)qe.oninput=function(){q=qe.value.trim().toLowerCase();paint()};
 c.querySelectorAll('.chip[data-st]').forEach(function(b){b.onclick=function(){fSt=b.dataset.st;c.querySelectorAll('.chip[data-st]').forEach(function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});paint()}});
 paint();
}

function badge(txt,kind){return '<span class="badge '+(kind||'dim')+'">'+esc(txt)+'</span>'}
function fmtTs(s){if(!s)return '—';var d=new Date(s);return d.toLocaleDateString(lang()==='ar'?'ar-EG-u-nu-latn':'en-GB',{day:'numeric',month:'short'})+' '+d.toLocaleTimeString(lang()==='ar'?'ar-EG-u-nu-latn':'en-GB',{hour:'2-digit',minute:'2-digit'})}
var ACT={
 ar:{admin_setup:'إعداد المدير',login:'تسجيل دخول',logout:'تسجيل خروج',
 challenge_create:'إنشاء تحدٍّ',challenge_update:'تعديل تحدٍّ',challenge_archive:'أرشفة/استعادة تحدٍّ',challenge_duplicate:'تكرار تحدٍّ',challenge_delete:'حذف تحدٍّ',
 article_create:'إنشاء رايتب',article_update:'تعديل رايتب',article_archive:'أرشفة/استعادة رايتب',
 investigations_create:'إنشاء تحقيق',investigations_update:'تعديل تحقيق',investigations_archive:'أرشفة تحقيق',
 categories_create:'إنشاء فئة',categories_update:'تعديل فئة',categories_archive:'أرشفة فئة',
 tags_create:'إنشاء وسم',tags_update:'تعديل وسم',tags_archive:'أرشفة وسم',
 site_settings:'تحديث إعدادات الموقع',fixed_update:'تحديث نصوص ثابتة',flag_set:'ضبط فلاج',flag_replace:'استبدال فلاج',flag_policy:'قواعد صيغة الفلاج',
 media_upload:'رفع وسائط',media_replace:'استبدال وسائط',media_restore:'استعادة وسائط أصلية',media_delete:'حذف وسائط',
 seo_update:'تحديث SEO',tag_rename:'إعادة تسمية وسم',player_disable:'تعطيل لاعب',player_enable:'تفعيل لاعب',password_change:'تغيير كلمة المرور'},
 en:{admin_setup:'Admin setup',login:'Sign-in',logout:'Sign-out',
 challenge_create:'Challenge created',challenge_update:'Challenge updated',challenge_archive:'Challenge archived/restored',challenge_duplicate:'Challenge duplicated',challenge_delete:'Challenge deleted',
 article_create:'Writeup created',article_update:'Writeup updated',article_archive:'Writeup archived/restored',
 investigations_create:'Investigation created',investigations_update:'Investigation updated',investigations_archive:'Investigation archived',
 categories_create:'Category created',categories_update:'Category updated',categories_archive:'Category archived',
 tags_create:'Tag created',tags_update:'Tag updated',tags_archive:'Tag archived',
 site_settings:'Site settings updated',fixed_update:'Fixed texts updated',flag_set:'Flag set',flag_replace:'Flag replaced',flag_policy:'Flag format rules',
 media_upload:'Media uploaded',media_replace:'Media replaced',media_restore:'Original asset restored',media_delete:'Media deleted',
 seo_update:'SEO updated',tag_rename:'Tag renamed',player_disable:'Player disabled',player_enable:'Player enabled',password_change:'Password changed'}
};
var RES={ar:{ok:'نجاح',failed:'فشل',denied:'مرفوض',correct:'صحيح',wrong:'خاطئ',already:'محلول مسبقًا',rate_limited:'تجاوز المعدل'},en:{ok:'ok',failed:'failed',denied:'denied',correct:'correct',wrong:'wrong',already:'already solved',rate_limited:'rate limited'}};
function actLabel(k){return (ACT[lang()]&&ACT[lang()][k])||k}
function resLabel(k){return (RES[lang()]&&RES[lang()][k])||k}

// Shared structured block editor. All values render as text in the public site.
function sectionFields(el,s){
 var publication=document.createElement('label');publication.className='sec-row-pub';var cb=document.createElement('input');cb.type='checkbox';cb.checked=s.published!==false;cb.onchange=function(){s.published=cb.checked};publication.appendChild(cb);publication.appendChild(document.createTextNode(lang()==='ar'?' ظاهر على الموقع':' Shown on the site'));el.appendChild(publication);

 var ar=lang()==='ar',w=document.createElement('div');w.className='section-fields';
 function input(key,label,val,area,arOnly){var d=document.createElement('div');d.className='field'+(arOnly?' ar-only':'');var l=document.createElement('label');var uid='sf-'+key+'-'+Math.random().toString(36).slice(2,7);l.htmlFor=uid;l.textContent=label;d.appendChild(l);var i=document.createElement(area?'textarea':'input');i.id=uid;i.className='input';if(area)i.rows=4;i.value=val==null?'':val;if(/src|url|code|json/i.test(key)){i.dir='ltr';i.classList.add('mono')}else if(/_en$/.test(key))i.dir='ltr';d.appendChild(i);w.appendChild(d);return i}
 function bind(k,label,arOnly){var i=input(k,label,s[k],false,arOnly);i.oninput=function(){s[k]=i.value}}
 if(s.type==='link')bind('url',ar?'الرابط (https)':'Link (https)');
 if(s.type==='image'){
  bind('src',ar?'مسار الصورة assets/…':'Image path assets/…');
  var row=document.createElement('div');row.className='inline-acts mb-3';
  var pick=document.createElement('button');pick.type='button';pick.className='btn ghost sm';pick.textContent=ar?'اختار أو ارفع صورة':'Choose or upload';
  pick.onclick=function(){pickInto(w.querySelector('[id^=sf-src-]'))};
  row.appendChild(pick);w.appendChild(row);
  bind('alt_ar','Alt AR',true);bind('alt_en',ar?'وصف الصورة لمن لا يراها':'Image description');bind('caption_ar',ar?'التعليق (عربي)':'Caption AR',true);bind('caption_en',ar?'التعليق':'Caption');
 }
 if(s.type==='code'){bind('label_ar',ar?'عنوان الكود (عربي)':'Code label AR',true);bind('label_en',ar?'عنوان الكود':'Code label')}
 if(s.type==='callout'){bind('title_ar',ar?'عنوان التنبيه (عربي)':'Callout title AR',true);bind('title_en',ar?'عنوان التنبيه':'Callout title')}
 if(s.type==='list'){
  var ol=document.createElement('label');ol.className='check mb-3';ol.innerHTML='<input type="checkbox"'+(s.ordered?' checked':'')+'> <span>'+(ar?'قائمة مرقّمة':'Numbered list')+'</span>';ol.firstChild.onchange=function(){s.ordered=this.checked};w.appendChild(ol);
  ['ar','en'].forEach(function(lng){var i=input('items_'+lng,ar?(lng==='ar'?'عناصر القائمة بالعربي، عنصر في كل سطر':'عناصر القائمة، عنصر في كل سطر'):(lng==='ar'?'List items in Arabic, one per line':'List items, one per line'),(s.items||[]).map(function(x){return x[lng]||''}).join('\n'),true,lng==='ar');i.oninput=function(){var lines=i.value.split('\n');var old=s.items||[];s.items=Array.from({length:Math.max(lines.length,old.length)},function(_,n){var o=Object.assign({},old[n]||{ar:'',en:''});o[lng]=lines[n]||'';return o}).filter(function(x){return x.ar||x.en})}});
 }
 if(s.type==='table'){
  // One line per row, cells separated by |. The first line is the header. Arabic text of each cell is kept.
  var help=document.createElement('p');help.className='small dim mb-3';help.textContent=ar?'كل صف في سطر، وافصل بين الخانات بعلامة | وأول سطر هو العناوين.':'One row per line, cells separated by | and the first line is the header.';w.appendChild(help);
  var rowText=function(r){return (r||[]).map(function(x){return String((x&&typeof x==='object'?x.en:x)||'').replace(/\|/g,'\\|').replace(/\n/g,' ')}).join(' | ')};
  var tx=input('table',ar?'الجدول':'Table',[rowText(s.headers)].concat((s.rows||[]).map(rowText)).join('\n').replace(/^\n+$/,''),true);tx.dir='ltr';tx.rows=6;tx.placeholder='Host | Role\nWS-01 | Victim';
  tx.oninput=function(){
   var old=[s.headers||[]].concat(s.rows||[]);
   var g=tx.value.split('\n').filter(function(x){return x.trim()}).map(function(line,y){return line.replace(/\\\|/g,'\u0001').split('|').map(function(x,k){var o=(old[y]||[])[k];return {ar:(o&&typeof o==='object'&&o.ar)||'',en:x.replace(/\u0001/g,'|').trim()}})});
   s.headers=g[0]||[];s.rows=g.slice(1);
  };
 }
 el.appendChild(w);
}

window.TORADMIN={contentList:contentList,flash:flash,slugify:slugify,autoId:autoId,createWithId:createWithId,step:step,stepMarks:stepMarks,whenField:whenField,dayField:dayField,today:today,stateOf:stateOf,stateBadge:stateBadge,pubBar:pubBar,bindPubBar:bindPubBar,setVals:setVals,openInvalid:openInvalid,showErrs:showErrs,isCopy:isCopy,pickInto:pickInto,typeOptions:typeOptions,parseText:parseText,sectionFields:sectionFields,csrf:function(){return CSRF},t:t,lang:lang,setLang:setLang,arabicEnabled:function(){return !!(ME&&ME.arabic_enabled)},api:api,boot:boot,shell:shell,esc:esc,toast:toast,modal:modal,icon:icon,art:art,errText:errText,errOf:errOf,badge:badge,fmtTs:fmtTs,actLabel:actLabel,resLabel:resLabel};
})();
