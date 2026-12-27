const C=window.SUPABASE,$=i=>document.getElementById(i);let S=null,jobs=[],reqs=[],trs=[],site={},editing=null,fromReq=null;
const say=m=>{$('msg').textContent=m;clearTimeout(say.t);say.t=setTimeout(()=>$('msg').textContent='',Math.max(3500,m.length*90))};
const auth=async(g,b)=>{const r=await fetch(C.url+'/auth/v1/token?grant_type='+g,{method:'POST',headers:{apikey:C.key,'Content-Type':'application/json'},body:JSON.stringify(b)});if(!r.ok)throw Object.assign(Error('E-posta veya şifre yanlış.'),{status:r.status});return r.json()};
// "Beni hatırla": şifre değil, yalnızca Supabase yenileme anahtarı saklanır
const RK='hr_admin_rt';
const saved=()=>{try{return localStorage.getItem(RK)}catch(e){return null}};
const keep=t=>{try{t?localStorage.setItem(RK,t):localStorage.removeItem(RK)}catch(e){}};
let renewing=null;
const renew=()=>renewing||(renewing=auth('refresh_token',{refresh_token:saved()||S.refresh_token}).then(x=>{S=x;if(saved())keep(x.refresh_token)}).finally(()=>renewing=null));
async function call(path,method='GET',body,h={},again=true){const file=body instanceof Blob;
const r=await fetch(C.url+path,{method,cache:'no-store',headers:{apikey:C.key,Authorization:'Bearer '+S.access_token,...(file?{}:{'Content-Type':'application/json'}),Prefer:'return=representation',...h},body:file?body:body&&JSON.stringify(body)});
if(r.status===401&&again){await renew();return call(path,method,body,h,false)}
if(!r.ok){const t=await r.text();throw Error(/Bucket not found/i.test(t)?'Sohbet deposu yok: Supabase’de sohbet.sql dosyasını çalıştırın.':/exceeded the maximum|too large/i.test(t)?'Dosya çok büyük.':/row-level security/i.test(t)?'İzin yok: sohbet.sql dosyasını çalıştırın.':'İşlem yapılamadı ('+r.status+'). '+t.slice(0,150))}const x=await r.text();return x?JSON.parse(x):[]}
const db=(p,m,b,h)=>call('/rest/v1/'+p,m,b,h);
const need=x=>{if(!x.length)throw Error('Yetki yok: hesabınız admins listesinde değil.')};
const run=async f=>{try{await f();await load();say('Tamam')}catch(e){say(e.message)}};
function el(tag,text,props){const e=document.createElement(tag);if(text)e.textContent=text;return Object.assign(e,props)}
function btn(t,f){return el('button',t,{type:'button',onclick:f})}
function del(f){const b=btn('Sil',()=>{if(!b.armed){b.armed=1;b.textContent='Emin misiniz?';return}run(f)});return b}
function card(box,text,...kids){const c=el('div','',{className:'c'}),d=el('div',text);d.style.whiteSpace='pre-line';c.append(d,...kids);$(box).append(c)}
const AY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const day=s=>{if(!s)return'';const[y,m,d]=s.split('-').map(Number);return d+' '+AY[m-1]+' ('+m+') '+y},tl=n=>Number(n).toLocaleString('tr-TR')+' ₺',today=()=>new Date().toLocaleDateString('sv-SE');
const ymd=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10).replace(/-/g,'')};
const info=j=>[day(j.s),j.n,j.tel,'Kalan: '+tl(j.fee-j.dep)].filter(Boolean).join('\n');
// Hatırlatma ayarları (gün, saat, toplu listede mi) bu cihazda saklanır
const MK='hr_rem';let rem={};try{rem=JSON.parse(localStorage.getItem(MK))||{}}catch(e){}
const opt=j=>({d:1,t:'10:00',off:false,...rem[j.id]});
const setOpt=(id,v)=>{rem[id]={...rem[id],...v};try{localStorage.setItem(MK,JSON.stringify(rem))}catch(e){}};
const when=j=>{const o=opt(j);return{date:ymd(j.s,-o.d),time:o.t.replace(':','')+'00',o}};
const future=j=>{const o=opt(j),x=new Date(j.s+'T'+o.t);x.setDate(x.getDate()-o.d);return x>new Date()};
const title=j=>(+opt(j).d?opt(j).d+' gün sonra düğün var: ':'Bugün düğün var: ')+(j.n||day(j.s));
function vevent(j){const q=v=>v.replace(/[\\;,]/g,'\\$&').replace(/\n/g,'\\n'),w=when(j),at=w.date+'T'+w.time;
return['BEGIN:VEVENT','UID:'+j.id+'@hozanremzi.com','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'SEQUENCE:'+Math.floor(Date.now()/1000),'DTSTART:'+at,'DURATION:PT1H','SUMMARY:'+q(title(j)),'DESCRIPTION:'+q(info(j)),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+q(title(j)),'TRIGGER:PT0M','END:VALARM','END:VEVENT']}
function ics(list,name){const x=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//HozanRemzi//TR',...list.flatMap(vevent),'END:VCALENDAR'].join('\r\n');
save(new Blob([x],{type:'text/calendar'}),name)}
const late='Hatırlatma zamanı geçmiş. Düzenle ile gün sayısını küçültün.';
function iphone(j){if(!future(j))return say(late);ics([j],'dugun-'+j.s+'.ics')}
function save(blob,name){const a=el('a','',{href:URL.createObjectURL(blob),download:name});document.body.append(a);a.click();a.remove()}
function android(j){if(!future(j))return say(late);const w=when(j),at=w.date+'T'+w.time,end=new Date(Date.UTC(+w.date.slice(0,4),w.date.slice(4,6)-1,+w.date.slice(6),+w.time.slice(0,2)+1,+w.time.slice(2,4))).toISOString().replace(/[-:]|\.\d+Z/g,'');
window.open('https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:title(j),dates:at+'/'+end,ctz:'Europe/Istanbul',details:info(j)}),'_blank','noopener')}
function fill(j){const f=$('jf');f.reset();for(const k of['s','e','n','tel','fee','dep'])if(j[k]!=null)f[k].value=j[k];if(j.s){f.e.value=j.e||j.s;f.s.dataset.p=j.s}if(j.id){f.rd.value=opt(j).d;f.rt.value=opt(j).t}}
$('jf').s.onchange=ev=>{const s=ev.target,e=$('jf').e;if(!e.value||e.value===s.dataset.p||e.value<s.value)e.value=s.value;s.dataset.p=s.value};
$('jf').onreset=()=>{$('jf').s.dataset.p='';editing=fromReq=null;$('jh').textContent='Yeni düğün'};
$('jf').onsubmit=ev=>{ev.preventDefault();const f=ev.target,j={s:f.s.value,e:f.e.value||f.s.value,n:f.n.value,tel:f.tel.value,fee:num(f.fee.value),dep:num(f.dep.value)};
if(!j.s)return say('Tarih seçin: gün, ay ve yıl.');
if(j.e<j.s||j.dep>j.fee)return say('Tarihi veya kaporayı kontrol edin.');
if(jobs.some(k=>k.id!==editing&&k.s<=j.e&&k.e>=j.s))return say('Bu tarihte zaten düğün var.');
const o={d:+f.rd.value,t:f.rt.value},files=[...f.chat.files],id=editing||'j'+Date.now();
run(async()=>{need(editing?await db('jobs?id=eq.'+editing,'PATCH',j):await db('jobs','POST',{id,...j}));setOpt(id,o);let bad='';if(files.length)try{await upload(id,files)}catch(e){bad=e.message}
if(fromReq)need(await db('requests?id=eq.'+fromReq,'PATCH',{status:'tutuldu'}));f.reset();if(bad)alert('Düğün kaydedildi ama sohbet yüklenemedi. Düğünün Sohbet butonundan tekrar ekleyin.')})};
function view(v){document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==v);document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>view(b.dataset.v));
let saving=Promise.resolve();
const reorder=l=>{const changed=[];l.forEach((x,i)=>{if(x.pos!==i+1){x.pos=i+1;changed.push([x.id,i+1])}});if(!changed.length)return;trs=l;draw();say('Kaydediliyor…');
saving=saving.then(()=>Promise.all(changed.map(([id,pos])=>db('tracks?id=eq.'+id,'PATCH',{pos}).then(need)))).then(()=>say('Tamam'),async e=>{await load();say(e.message)})};
const move=(k,d)=>{const l=[...trs];if(!l[k+d])return;[l[k],l[k+d]]=[l[k+d],l[k]];reorder(l)};
const top1=k=>{const l=[...trs];l.unshift(...l.splice(k,1));reorder(l)};
function pick(j){const l=el('label'),c=el('input','',{type:'checkbox',checked:!opt(j).off});c.style.width='auto';c.onchange=()=>setOpt(j.id,{off:!c.checked});l.append(c,' Toplu hatırlatmaya dahil');return l}
$('bulk').onclick=()=>{const all=jobs.filter(j=>j.e>=today()&&!opt(j).off),list=all.filter(future),n=all.length-list.length;
if(!list.length)return say(n?late:'Eklenecek düğün yok.');ics(list,'dugun-hatirlatmalari.ics');say(list.length+' düğün takvim dosyasına eklendi'+(n?', '+n+' tanesinin zamanı geçmiş.':'.'))};
function draw(){$('reqs').textContent=reqs.length?'':'Henüz talep yok.';
reqs.forEach(r=>{const booked=r.status==='tutuldu',c=el('input','',{type:'checkbox',checked:booked,disabled:booked});c.style.width='auto';
c.onchange=()=>{fill({s:r.d,n:r.name+' / '+r.city,tel:r.tel});fromReq=r.id;$('jh').textContent='Talebi düğüne çevir: ücreti yazıp kaydedin';view('job');c.checked=false;scrollTo(0,0)};
const l=el('label');l.append(c,' Düğün tutuldu');
card('reqs',[day(r.d)+' · '+r.city,r.name+' · '+r.tel,r.note].filter(Boolean).join('\n'),l,el('a','WhatsApp',{className:'b',target:'_blank',rel:'noopener',href:'https://wa.me/'+r.tel.replace(/\D/g,'').replace(/^00/,'').replace(/^0/,'90')}),del(async()=>need(await db('requests?id=eq.'+r.id,'DELETE'))))});
$('jobs').textContent='';let rest=0;
jobs.forEach(j=>{const active=j.e>=today();if(active)rest+=j.fee-j.dep;
card('jobs',(active?'🟢 Aktif':'✔ Geçti')+'\n'+info(j)+'\nÜcret: '+tl(j.fee)+' · Kapora: '+tl(j.dep)+(active?'\n🔔 '+opt(j).d+' gün önce, saat '+opt(j).t:''),...(active?[pick(j),btn('🍏 iPhone hatırlat',()=>iphone(j)),btn('🤖 Android hatırlat',()=>android(j))]:[]),btn('Düzenle',()=>{fill(j);editing=j.id;$('jh').textContent='Düğünü düzenle';scrollTo(0,0)}),del(async()=>need(await db('jobs?id=eq.'+j.id,'DELETE'))))});
$('sum').textContent='Aktif düğünlerden alınacak: '+tl(rest);
$('trs').textContent='';trs.forEach((x,k)=>{const href=x.kind==='yt'?'https://www.youtube.com/watch?v='+x.src:x.src;
card('trs',(k+1)+'. '+(isLocked(x)?'🔒 ':'')+x.title,el('a','Aç',{className:'b',href,target:'_blank',rel:'noopener'}),btn('En başa al',()=>top1(k)),btn('Bir üste al',()=>move(k,-1)),btn('Bir alta al',()=>move(k,1)),
btn(isLocked(x)?'Kilidi aç':'Başlığı kilitle',()=>run(()=>lockTitle(x.id,!isLocked(x)))),
btn('Başlık',()=>{const i=el('input','',{value:x.title}),c=$('trs').children[k];c.append(i,btn('Kaydet',()=>run(async()=>{need(await db('tracks?id=eq.'+x.id,'PATCH',{title:i.value}));await lockTitle(x.id,true)})))}),
del(async()=>need(await db('tracks?id=eq.'+x.id,'DELETE'))))})}
async function load(){[reqs,jobs,trs]=await Promise.all([db('requests?select=*&order=created_at.desc'),db('jobs?select=id,s,e,n,tel,fee,dep&order=s'),db('tracks?select=*&order=pos,id')]);draw()}
const vid=u=>(u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/|v\/))([\w-]{11})/i)||[])[1];
const same=x=>{if(x.kind==='yt')return 'yt:'+x.src;const id=vid(x.src);if(id)return 'yt:'+id;
try{const u=new URL(x.src);for(const k of[...u.searchParams.keys()])if(/^(si|feature|utm_\w+|fbclid|igsh)$/i.test(k))u.searchParams.delete(k);
return u.hostname.replace(/^(www|m)\./,'')+u.pathname.replace(/\/+$/,'')+u.search}catch(e){return x.src}};
const addTrack=async r=>{const now=await db('tracks?select=kind,src'),k=same(r);
if(now.some(x=>same(x)===k))throw Error('Bu link zaten listede, tekrar eklenmedi.');
return need(await db('tracks?on_conflict=src','POST',{...r,pos:trs.length+1},{Prefer:'resolution=ignore-duplicates,return=representation'}))};
$('mf').onsubmit=ev=>{ev.preventDefault();const f=ev.target,raw=f.u.value.trim();
// Paylaşım yazısının içinden linki al; https:// yoksa ekle
let u=(raw.match(/https?:\/\/\S+/i)||[raw])[0].replace(/^http:/i,'https:');
if(!/^https:/i.test(u)&&/^[\w-]+(\.[\w-]+)+([\/?#]\S*)?$/.test(u))u='https://'+u;
u=u.replace(/^https:/i,'https:');const id=vid(u);
let host='';try{host=new URL(u).hostname.replace(/^www\./,'')}catch(e){}
const name=/(^|\.)amazon\./.test(host)?(host.startsWith('music.')?'Amazon Music':'Amazon Prime'):/(^|\.)primevideo\.com$/.test(host)?'Prime Video':host;
if(!host||!u.startsWith('https://'))return say('Geçerli bir link yapıştırın.');
run(async()=>{await addTrack({kind:id?'yt':'link',src:id||u,title:f.t.value||name});if(f.t.value){const r=await db('tracks?select=id&src=eq.'+encodeURIComponent(id||u));if(r[0])await lockTitle(r[0].id,true)}f.reset()})};
$('mp3').onchange=ev=>run(async()=>{say('Yükleniyor…');for(const file of ev.target.files){const n=Date.now()+(/m4a$/i.test(file.name)?'.m4a':'.mp3');
await call('/storage/v1/object/songs/'+n,'POST',file,{'Content-Type':file.type||'audio/mpeg'});await addTrack({kind:'mp3',src:C.url+'/storage/v1/object/public/songs/'+n,title:file.name.replace(/\.\w+$/,'')});trs.length++}ev.target.value=''});
// Elle yazılan başlıklar kilitlenir; toplu güncelleme bunlara dokunmaz
const isLocked=x=>(site.locked||[]).includes(x.id);
async function lockTitle(id,on){const d=((await db('site?select=data&id=eq.1'))[0]||{}).data||{},l=new Set(d.locked||[]);on?l.add(id):l.delete(id);d.locked=[...l];
need(await db('site?on_conflict=id','POST',{id:1,data:d},{Prefer:'resolution=merge-duplicates,return=representation'}));site=d}
const F={email:'E-posta adresi (sitede görünür)',phone:'Telefon / WhatsApp (Türkiye, 90 ile)',intl:'Yurt dışı WhatsApp (ülke koduyla)',instagram:'Instagram linki',tiktok:'TikTok linki',facebook:'Facebook linki',youtube:'YouTube kanal linki',title:'Google başlığı (60 karaktere kadar)',desc:'Google açıklaması (160 karaktere kadar)',keys:'Anahtar kelimeler',gverify:'Google doğrulama kodu (yalnızca content="..." içi veya tüm etiket)'};
for(const[k,l]of Object.entries(F)){const lb=el('label',l);lb.append(el(k==='desc'?'textarea':'input','',{id:'s_'+k}));if(k==='email'){lb.lastChild.type='email';lb.lastChild.autocomplete='email';$('sfields').append(el('h2','Profilim'),lb,el('h2','Site bilgileri'))}else $('sfields').append(lb)}
$('sf').onsubmit=ev=>{ev.preventDefault();const s={};for(const k in F){let v=$('s_'+k).value.trim();
if(k==='phone'||k==='intl'){v=v.replace(/\D/g,'').replace(/^00/,'').replace(/^0/,'90');if(v.length===10&&v[0]==='5')v='90'+v}
else if(k==='gverify')v=(v.match(/content=["']([^"']+)/)||[0,v])[1];
else if(v&&['instagram','tiktok','facebook','youtube'].includes(k))v='https://'+v.replace(/^https?:\/\//i,'');
if(v)s[k]=v}
if(site.locked)s.locked=site.locked;if(site.cats)s.cats=site.cats;
run(async()=>{need(await db('site?on_conflict=id','POST',{id:1,data:s},{Prefer:'resolution=merge-duplicates,return=representation'}));site=s})};
$('dl').onclick=async()=>{const d=new DOMParser().parseFromString(await(await fetch('../index.html',{cache:'no-store'})).text(),'text/html');
const meta=(a,n,v)=>{if(!v)return;let m=d.querySelector(`meta[${a}="${n}"]`);if(!m){m=d.createElement('meta');m.setAttribute(a,n);d.head.append(m)}m.content=v};
if(site.title)d.title=site.title;
let ma=d.getElementById('smail');if(ma){ma.previousSibling.remove();ma.remove()}
const ld=d.querySelector('script[type="application/ld+json"]'),info=JSON.parse(ld.textContent);delete info.email;
if(site.email){info.email=site.email;ma=d.createElement('a');ma.id='smail';ma.href='mailto:'+site.email;ma.textContent=site.email;d.querySelector('footer').append(d.createElement('br'),ma)}
ld.textContent=JSON.stringify(info).replace(/</g,'\\u003c');meta('property','og:title',site.title);meta('name','description',site.desc);meta('property','og:description',site.desc);meta('name','keywords',site.keys);meta('name','google-site-verification',site.gverify);
save(new Blob(['<!doctype html>\n'+d.documentElement.outerHTML],{type:'text/html'}),'index.html')};
$('npb').onclick=async()=>{if($('np').value.length<8)return say('En az 8 karakter.');try{await call('/auth/v1/user','PUT',{password:$('np').value});$('np').value='';say('Şifre değişti')}catch(e){say(e.message)}};
async function enter(){
site=((await db('site?select=data&id=eq.1'))[0]||{}).data||{};for(const k in F)$('s_'+k).value=site[k]||'';await load();$('pw').value='';$('login').hidden=true;$('app').hidden=false;view('req')}
$('login').onsubmit=async ev=>{ev.preventDefault();try{S=await auth('password',{email:$('mail').value.trim(),password:$('pw').value});
keep($('rem').checked?S.refresh_token:null);await enter()}catch(e){say(e.message)}};
$('out').onclick=async()=>{keep(null);try{await fetch(C.url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:C.key,Authorization:'Bearer '+S.access_token}})}catch(e){}location.reload()};
function preview(x){
if(x.kind==='mp3')return el('audio','',{controls:true,preload:'none',src:x.src});
const frame=(src,h)=>{const f=el('iframe','',{src,loading:'lazy',allow:'autoplay; encrypted-media; fullscreen'});f.style.height=h;return f};
if(x.kind==='yt'){const b=el('button','',{type:'button',className:'thumb',title:'Oynat'});b.append(el('img','',{src:'https://i.ytimg.com/vi/'+x.src+'/hqdefault.jpg',alt:x.title,loading:'lazy'}),el('span','▶'));b.onclick=()=>b.replaceWith(frame('https://www.youtube-nocookie.com/embed/'+x.src+'?autoplay=1','200px'));return b}
let u;try{u=new URL(x.src)}catch(e){return el('small',x.src)}const h=u.hostname.replace(/^www\./,''),p=u.pathname;let m;
if(h==='open.spotify.com'&&(m=p.match(/(artist|album|track|playlist)\/(\w+)/)))return frame('https://open.spotify.com/embed/'+m[1]+'/'+m[2],m[1]==='track'?'152px':'352px');
if(h==='deezer.com'&&(m=p.match(/(artist|album|track|playlist)\/(\d+)/)))return frame('https://widget.deezer.com/widget/dark/'+m[1]+'/'+m[2]+(m[1]==='artist'?'/top_tracks':''),'300px');
if(h==='music.apple.com')return frame('https://embed.music.apple.com'+p+u.search,'450px');
if(h==='soundcloud.com')return frame('https://w.soundcloud.com/player/?url='+encodeURIComponent(x.src),'300px');
return el('small',x.src)}
const drawBase=draw;draw=function(){drawBase();trs.forEach((x,k)=>{const c=$('trs').children[k];c.insertBefore(preview(x),c.children[1])})};
// Düğün/müzik terimleri için sözlük [Kürtçe, İngilizce]; sözlükte yoksa MyMemory (ücretsiz) denenir
const DICT={'halay':['Govend','Halay Dance'],'halaylar':['Govend','Halay Dances'],'halay havaları':['Stranên Govendê','Halay Songs'],'düğün':['Dawet','Wedding'],'düğünler':['Dawet','Weddings'],'düğün halayı':['Govenda Dawetê','Wedding Halay'],'düğün şarkıları':['Stranên Dawetê','Wedding Songs'],'ağır halay':['Govenda Giran','Slow Halay'],'hızlı halay':['Govenda Bilez','Fast Halay'],'2 ayak':['Dugavî','2-Step Halay'],'3 ayak':['Sêgavî','3-Step Halay'],'kına':['Hine','Henna'],'kına gecesi':['Şeva Hineyê','Henna Night'],'şarkı':['Stran','Song'],'şarkılar':['Stran','Songs'],'kürtçe şarkılar':['Stranên Kurdî','Kurdish Songs'],'aşk şarkıları':['Stranên Evînê','Love Songs'],'konser':['Konser','Concert'],'konserler':['Konser','Concerts'],'video':['Vîdyo','Video'],'videolar':['Vîdyo','Videos'],'klipler':['Klîp','Music Videos'],'canlı':['Zindî','Live'],'yeni':['Nû','New'],'yeni şarkılar':['Stranên Nû','New Songs']};
const fold=v=>v.trim().replace(/\s+/g,' ').toLocaleLowerCase('tr');
// Çevrilemezse (servis aynı kelimeyi veya Arap harfli metin döndürürse) boş döner
async function auto(text,lang){const hit=DICT[fold(text)];if(hit)return hit[lang==='ku'?0:1];
try{const r=await(await fetch('https://api.mymemory.translated.net/get?langpair=tr|'+lang+'&q='+encodeURIComponent(text))).json(),v=String(r.responseData.translatedText||'').trim();
return +r.responseStatus===200&&!/MYMEMORY WARNING/i.test(v)&&!/[\u0600-\u06FF]/.test(v)&&fold(v)!==fold(text)?v:''}catch(e){return ''}}
const missing=(name,a,b)=>{const m=[!a&&'Kürtçe',!b&&'İngilizce'].filter(Boolean);if(m.length)say('"'+name+'" için '+m.join(' ve ')+' çeviri bulunamadı. Kutuya elle yazıp "Seçili kategoriyi çevir ve kaydet" butonuna basın.')};
// Kategoriler: site ayarlarında {name, ids} olarak saklanır
const sel=new Set();let target='',find='';
async function saveCats(change){const d=((await db('site?select=data&id=eq.1'))[0]||{}).data||{};d.cats=change(d.cats||[]);
need(await db('site?on_conflict=id','POST',{id:1,data:d},{Prefer:'resolution=merge-duplicates,return=representation'}));site=d}
const catBox=el('div','',{className:'c'});$('trs').before(catBox);
const catDraw=draw;draw=function(){catDraw();const cats=site.cats||[];if(!cats.some(c=>c.name===target))target=cats[0]?cats[0].name:'';
catBox.textContent='';const name=el('input','',{placeholder:'Kategori adı (ör. 3 Ayak, Xerzanî)'});
const ku=el('input','',{placeholder:'Kürtçe adı (boşsa otomatik)'}),en=el('input','',{placeholder:'İngilizce adı (boşsa otomatik)'});
catBox.append(el('h2','Kategoriler'),name,ku,en,btn('Kategori aç',()=>{const n=name.value.trim();if(!n)return say('Kategori adı yazın.');
if(cats.some(c=>c.name.toLowerCase()===n.toLowerCase()))return say('Bu kategori zaten var.');target=n;let k=ku.value.trim(),e=en.value.trim();run(async()=>{k=k||await auto(n,'ku');e=e||await auto(n,'en');await saveCats(l=>[...l,{name:n,ku:k,en:e,ids:[]}])}).then(()=>missing(n,k,e))}));
const list=el('select');for(const c of cats)list.append(el('option',c.name+(c.ku||c.en?' / '+(c.ku||'-')+' / '+(c.en||'-'):'')+' ('+c.ids.filter(id=>trs.some(x=>x.id===id)).length+')',{value:c.name}));list.value=target;list.onchange=()=>target=list.value;
const q=el('input','',{placeholder:'Başlıkta ara (ör. xerzani)',value:find}),count=el('small');
const cards=[...$('trs').children],norm=v=>v.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
const tally=()=>count.textContent=' '+sel.size+' seçili';
const filter=()=>{find=q.value;trs.forEach((x,k)=>cards[k].hidden=!norm(x.title).includes(norm(find)))};q.oninput=filter;
trs.forEach((x,k)=>{if(x.kind==='link')return;const l=el('label'),c=el('input','',{type:'checkbox',checked:sel.has(x.id)});c.style.width='auto';
c.onchange=()=>{c.checked?sel.add(x.id):sel.delete(x.id);tally()};l.append(c,' Seç');
const inCats=cats.filter(g=>g.ids.includes(x.id)).map(g=>g.name).join(', ');if(inCats)l.append(' · Kategori: '+inCats);cards[k].prepend(l)});
const apply=add=>{if(!target)return say('Önce kategori açın.');if(!sel.size)return say('Önce video seçin.');const ids=[...sel],t=target;
run(async()=>{await saveCats(l=>l.map(c=>c.name!==t?c:{...c,ids:add?[...new Set([...c.ids,...ids])]:c.ids.filter(i=>!sel.has(i))}));sel.clear()})};
const all=btn('Görünenlerin tümünü seç',()=>{trs.forEach((x,k)=>{if(x.kind!=='link'&&!cards[k].hidden){sel.add(x.id);cards[k].querySelector('input[type=checkbox]').checked=true}});tally()});
const none=btn('Seçimi temizle',()=>{sel.clear();cards.forEach(c=>{const i=c.querySelector('input[type=checkbox]');if(i)i.checked=false});tally()});
const del=btn('Kategoriyi sil',()=>{if(!target)return;if(del.dataset.armed!==target){del.dataset.armed=target;del.textContent='"'+target+'" silinsin mi? Onayla';return}const t=target;run(()=>saveCats(l=>l.filter(c=>c.name!==t)))});
catBox.append(btn('Seçili kategoriyi çevir ve kaydet',()=>{if(!target)return say('Önce kategori açın.');const k=ku.value.trim(),e=en.value.trim(),t=target;let a,b;run(async()=>{a=k||await auto(t,'ku');b=e||await auto(t,'en');await saveCats(l=>l.map(c=>c.name!==t?c:{...c,ku:a||c.ku,en:b||c.en}))}).then(()=>missing(t,a,b))}));
catBox.append(list,q,all,none,btn('Seçilenleri ekle',()=>apply(true)),btn('Seçilenleri çıkar',()=>apply(false)),del,count);tally();filter()};
// Sayfa açılınca kayıtlı oturum varsa şifre sormadan gir
if(saved()){$('login').hidden=true;say('Giriş yapılıyor…');
renew().then(enter).then(()=>say('')).catch(e=>{const bad=[400,401,403].includes(e.status);if(bad)keep(null);$('login').hidden=false;say(bad?'Oturum süresi dolmuş, tekrar giriş yapın.':'Bağlanılamadı, sayfayı yenileyin.')})}

// Sohbet yedekleri: gizli depoda, chats/<kullanıcı>/<düğün>/ altında
const folder=id=>S.user.id+'/'+id+'/';
async function upload(id,files){for(const [k,f] of files.entries()){const ext=(f.name.match(/\.\w{1,5}$/)||[''])[0].toLowerCase();
const stem=f.name.slice(0,f.name.length-ext.length).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^\w.-]+/g,'_').slice(0,60);
await call('/storage/v1/object/chats/'+folder(id)+Date.now()+k+'-'+stem+ext,'POST',f,{'Content-Type':f.type||'application/octet-stream'})}}
async function blobOf(path,again=true){const r=await fetch(C.url+'/storage/v1/object/authenticated/chats/'+path,{cache:'no-store',headers:{apikey:C.key,Authorization:'Bearer '+S.access_token}});
if(!r.ok){if(again){await renew();return blobOf(path,false)}throw Error('Dosya açılamadı.')}return r.blob()}
// WhatsApp .zip içinden sohbet metnini okur
async function zipText(blob){const b=await blob.arrayBuffer(),v=new DataView(b);let e=b.byteLength-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;
if(e<0)return null;let p=v.getUint32(e+16,true);for(let n=v.getUint16(e+10,true);n>0;n--){const m=v.getUint16(p+10,true),size=v.getUint32(p+20,true),len=v.getUint16(p+28,true),at=v.getUint32(p+42,true);
if(new TextDecoder().decode(new Uint8Array(b,p+46,len)).endsWith('.txt')){const data=blob.slice(at+30+v.getUint16(at+26,true)+v.getUint16(at+28,true)).slice(0,size);
return m?new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():data.text()}
p+=46+len+v.getUint16(p+30,true)+v.getUint16(p+32,true)}return null}
async function show(path,box){box.textContent='Açılıyor…';try{const blob=await blobOf(path),name=path.split('/').pop();
const text=/\.txt$/i.test(name)?await blob.text():/\.zip$/i.test(name)?await zipText(blob):null;
box.textContent='';box.append(btn('⬇ Telefona indir',()=>save(blob,name)));
if(text!==null){const d=el('div',text);d.style.cssText='white-space:pre-wrap;max-height:60vh;overflow:auto;margin-top:8px';box.append(d)}
else if(/\.(jpe?g|png|webp|gif|heic)$/i.test(name))box.append(el('img','',{src:URL.createObjectURL(blob),alt:name}))}catch(e){box.textContent='Açılamadı: '+e.message}}
async function chats(j,box){box.textContent='Yükleniyor…';try{const list=await call('/storage/v1/object/list/chats','POST',{prefix:folder(j.id),limit:100});
box.textContent=list.length?'':'Henüz sohbet eklenmedi.';
for(const x of list){const row=el('div'),out=el('div'),path=folder(j.id)+x.name;
const rm=btn('Sil',async()=>{if(!rm.armed){rm.armed=1;rm.textContent='Kanıt silinecek, emin misiniz?';return}try{await call('/storage/v1/object/chats/'+path,'DELETE');chats(j,box)}catch(e){say(e.message)}});
row.append(el('div',x.name.replace(/^\d+-/,'')+' ('+day((x.created_at||'').slice(0,10))+')'),btn('Oku',()=>show(path,out)),rm,out);box.append(row)}
const add=el('input','',{type:'file',multiple:true,accept:$('jf').chat.accept}),l=el('label','Sohbet yedeği ekle');l.append(add);
add.onchange=async()=>{say('Yükleniyor…');try{await upload(j.id,[...add.files]);say('Eklendi');chats(j,box)}catch(e){say(e.message)}};box.append(l)}
catch(e){box.textContent='Sohbet bölümü açılamadı. sohbet.sql çalıştırıldı mı?'}}
const drawJobs=draw;draw=function(){drawJobs();jobs.forEach((j,k)=>{const c=$('jobs').children[k],box=el('div'),tel=(j.tel||'').replace(/\D/g,'').replace(/^00/,'').replace(/^0/,'90');
if(tel)c.append(el('a','WhatsApp',{className:'b',target:'_blank',rel:'noopener',href:'https://wa.me/'+(tel.length===10&&tel[0]==='5'?'90':'')+tel}));
c.append(btn('💬 Sohbet yedeği',()=>chats(j,box)),box)})};

// Tarih seçimi: ay adının yanında numarası yazar, örn. Eylül (9)
const two=n=>String(n).padStart(2,'0'),opts=(s,first,list)=>{s.textContent='';s.append(new Option(first,''),...list.map(([v,t])=>new Option(t,v)))};
function picker(box,input){const[d,m,y]=['Gün','Ay','Yıl'].map(t=>{const s=el('select');s.setAttribute('aria-label',t);$(box).append(s);return s});
const now=new Date().getFullYear(),years=[...Array(8)].map((_,i)=>[now-2+i,now-2+i]);
const days=()=>{const v=+d.value,n=new Date(+y.value||2028,+m.value||1,0).getDate();opts(d,'Gün',[...Array(n)].map((_,i)=>[i+1,i+1]));if(v)d.value=Math.min(v,n)};
opts(m,'Ay',AY.map((a,i)=>[i+1,a+' ('+(i+1)+')']));opts(y,'Yıl',years);days();
const set=()=>{days();if(d.value&&m.value&&!y.value)y.value=new Date(now,m.value-1,+d.value,23,59)<new Date()?now+1:now;
input.value=d.value&&m.value&&y.value?y.value+'-'+two(m.value)+'-'+two(d.value):'';input.dispatchEvent(new Event('change'))};
d.onchange=m.onchange=y.onchange=set;
return()=>{const[a,b,c]=input.value?input.value.split('-').map(Number):['','',''];if(a&&![...y.options].some(o=>+o.value===a))y.add(new Option(a,a));y.value=a;m.value=b;days();d.value=c}}
const showS=picker('ds',$('jf').s),showE=picker('de',$('jf').e);
$('jf').s.addEventListener('change',showE);
$('jf').addEventListener('reset',()=>setTimeout(()=>{showS();showE()}));

// Para kutuları: yazarken 100.000 şeklinde gösterir, altında "100 bin TL" yazar
function num(v){return +String(v).replace(/\D/g,'')}
const words=n=>[[Math.floor(n/1e6),'milyon'],[Math.floor(n%1e6/1e3),'bin'],[n%1e3,'']].filter(x=>x[0]).map(x=>(x[0]+' '+x[1]).trim()).join(' ');
function money(i){const at=i.selectionStart??i.value.length,before=i.value.slice(0,at).replace(/\D/g,'').length,digits=i.value.replace(/\D/g,'').slice(0,9);
i.value=digits?Number(digits).toLocaleString('tr-TR'):'';
if(document.activeElement===i){let p=0,c=0;while(p<i.value.length&&c<before)if(/\d/.test(i.value[p++]))c++;i.setSelectionRange(p,p)}
i.nextElementSibling.textContent=+digits?words(+digits)+' TL':''}
const cash=[$('jf').fee,$('jf').dep],showCash=()=>cash.forEach(money);
cash.forEach(i=>i.oninput=()=>money(i));
$('jf').addEventListener('reset',()=>setTimeout(showCash));
const fillBase=fill;fill=function(x){fillBase(x);showCash()};

{const box=el('div'),name=el('input','',{placeholder:'Yeni başlık (tüm liste için)'}),num=el('input','',{type:'checkbox'}),lab=el('label'),b=btn('Tüm başlıkları güncelle',()=>{const t=name.value.trim();if(!t)return say('Başlık yazın.');
const n=trs.filter(x=>!isLocked(x)).length;if(!n)return say('Tüm başlıklar kilitli.');
if(!b.armed){b.armed=1;b.textContent=n+' başlık değişecek, '+(trs.length-n)+' kilitli korunacak. Onayla';return}b.armed=0;b.textContent='Tüm başlıkları güncelle';
run(async()=>{await saving;await Promise.all(trs.map((x,k)=>isLocked(x)?0:db('tracks?id=eq.'+x.id,'PATCH',{title:num.checked?t+' '+(k+1):t}).then(need)))})});
const reset=()=>{b.armed=0;b.textContent='Tüm başlıkları güncelle'};name.oninput=num.onchange=reset;num.style.width='auto';lab.append(num,' Numara ekle (1, 2, 3…)');box.append(name,lab,b);$('trs').before(box)}
