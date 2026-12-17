const DB_NAME='songwriter-studio-db', DB_VERSION=2;
let db, currentSongId=null, saveTimer=null, sections=[];
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains('songs'))d.createObjectStore('songs',{keyPath:'id'});if(!d.objectStoreNames.contains('ideas'))d.createObjectStore('ideas',{keyPath:'id'});if(!d.objectStoreNames.contains('rhymes'))d.createObjectStore('rhymes',{keyPath:'id'});if(!d.objectStoreNames.contains('beats'))d.createObjectStore('beats',{keyPath:'id'});if(!d.objectStoreNames.contains('recordings'))d.createObjectStore('recordings',{keyPath:'id'});if(!d.objectStoreNames.contains('versions'))d.createObjectStore('versions',{keyPath:'id'});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function store(name,mode='readonly'){return db.transaction(name,mode).objectStore(name)}
function all(name){return new Promise((res,rej)=>{const r=store(name).getAll();r.onsuccess=()=>res(r.result||[]);r.onerror=()=>rej(r.error)})}
function put(name,value){return new Promise((res,rej)=>{const r=store(name,'readwrite').put(value);r.onsuccess=()=>res(value);r.onerror=()=>rej(r.error)})}
function del(name,id){return new Promise((res,rej)=>{const r=store(name,'readwrite').delete(id);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1900)}
function showScreen(name){$$('.screen').forEach(x=>x.classList.toggle('active',x.id===name+'Screen'));$$('.tab').forEach(x=>x.classList.toggle('active',x.dataset.nav===name));if(name==='library')renderSongs();if(name==='home')renderRecent();if(name==='ideas')renderIdeas();if(name==='rhymes')renderRhymes();if(name==='studio')renderStudio();if(name==='learning')renderLearning();window.scrollTo(0,0)}
$$('[data-nav]').forEach(b=>b.addEventListener('click',()=>{const n=b.dataset.nav;if(n==='editor'&&!currentSongId){createSong();return}showScreen(n)}));
function newSong(){currentSongId=uid();sections=[{id:uid(),name:'Куплет 1',text:''},{id:uid(),name:'Припев',text:''}];$('#songTitle').value='';$('#songGenre').value='';$('#songBpm').value='';if($('#songStatus'))$('#songStatus').value='Идея';if($('#songCover'))$('#songCover').value='';renderSections();showScreen('editor');$('#songTitle').focus();$('#saveState').textContent='Новый проект'}
async function createSong(){newSong()}
$('#newSongBtn').onclick=createSong;$('#libraryAdd').onclick=createSong;
function renderSections(){const root=$('#lyricsSections');root.innerHTML='';sections.forEach((s,i)=>{const el=document.createElement('div');el.className='lyric-block';el.innerHTML=`<div class="lyric-head"><b></b><div><button type="button" class="move-up" aria-label="Выше">↑</button><button type="button" class="move-down" aria-label="Ниже">↓</button><button type="button" aria-label="Удалить часть">Удалить ×</button></div></div><textarea placeholder="Начни писать здесь…"></textarea><div class="inline-rhyme-tools"><button type="button" class="tool inline-rhyme-btn">⌁ Рифмы к последнему слову</button><span class="inline-rhyme-hint">Подбор работает офлайн</span></div><div class="inline-rhyme-results" hidden></div>`;el.querySelector('b').textContent=s.name;const lyricArea=el.querySelector('textarea');lyricArea.value=s.text;lyricArea.addEventListener('input',e=>{s.text=e.target.value;updateCounts();scheduleSave()});el.querySelector('.inline-rhyme-btn').onclick=()=>{const result=el.querySelector('.inline-rhyme-results');const last=(lyricArea.value.trim().split(/\s+/).pop()||'').replace(/[^а-яёa-z']/gi,'');if(!last){toast('Сначала напиши строку');return}const groups=findRhymeGroups(last);result.innerHTML='';const items=[...groups.exact.map(x=>({...x,kind:'Сильная'})),...groups.multi.slice(0,12).map(x=>({...x,kind:'Многосложная'})),...groups.near.slice(0,10).map(x=>({...x,kind:'Приближённая'})),...groups.phrases.map(x=>({...x,kind:'Фраза'}))];if(!items.length){result.textContent='В локальном словаре нет подходящих вариантов. Попробуй другое слово.'}else{items.slice(0,22).forEach(item=>{const b=document.createElement('button');b.type='button';b.className='rhyme-chip';b.textContent=item.word;b.title=item.kind+' рифма · '+(item.lang==='en'?'English':'Русский');b.onclick=()=>{const a=lyricArea.selectionStart,z=lyricArea.selectionEnd;lyricArea.setRangeText(item.word,a,z,'end');s.text=lyricArea.value;updateCounts();scheduleSave();lyricArea.focus();toast('Вариант вставлен в текст')};result.appendChild(b)})}result.hidden=false};el.querySelector('.move-up').onclick=()=>{if(i>0){[sections[i-1],sections[i]]=[sections[i],sections[i-1]];renderSections();scheduleSave()}};el.querySelector('.move-down').onclick=()=>{if(i<sections.length-1){[sections[i+1],sections[i]]=[sections[i],sections[i+1]];renderSections();scheduleSave()}};el.querySelector('button[aria-label="Удалить часть"]').onclick=()=>{if(sections.length===1){toast('В песне должна остаться хотя бы одна часть');return}sections=sections.filter(x=>x.id!==s.id);renderSections();scheduleSave()};root.appendChild(el)});updateCounts()}
function updateCounts(){const text=sections.map(s=>s.text).join('\n');const words=text.trim()?text.trim().split(/\s+/).length:0;const lines=text?text.split('\n').filter(x=>x.trim()).length:0;$('#wordCount').textContent=`${words} слов · ${lines} строк`}
function getSong(){return{id:currentSongId,title:$('#songTitle').value.trim()||'Без названия',genre:$('#songGenre').value.trim(),bpm:$('#songBpm').value.trim(),status:$('#songStatus')?.value||'Идея',cover:$('#songCover')?.value||'',sections:sections.map(s=>({...s})),updatedAt:Date.now()}}
async function saveCurrent(){if(!currentSongId)return;await put('songs',getSong());$('#saveState').textContent='Сохранено';}
function scheduleSave(){if(!currentSongId)return;$('#saveState').textContent='Сохранение…';clearTimeout(saveTimer);saveTimer=setTimeout(()=>saveCurrent().then(()=>renderRecent()),450)}
['#songTitle','#songGenre','#songBpm','#songStatus','#songCover'].forEach(sel=>$(sel).addEventListener('input',scheduleSave));
$('#saveSongBtn').onclick=async()=>{await saveCurrent();toast('Песня сохранена');renderRecent()};
$('#addSectionBtn').onclick=()=>{const name=prompt('Название части песни','Куплет 2');if(name&&name.trim()){sections.push({id:uid(),name:name.trim(),text:''});renderSections();scheduleSave()}};
$$('.tool').forEach(b=>b.onclick=()=>{const name=b.dataset.section;sections.push({id:uid(),name,text:''});renderSections();$$('.tool').forEach(x=>x.classList.toggle('active',x===b));scheduleSave()});
$('#backBtn').onclick=async()=>{await saveCurrent();showScreen('library')};
async function openSong(id){const songs=await all('songs'),song=songs.find(s=>s.id===id);if(!song)return;currentSongId=id;sections=(song.sections||[]).map(s=>({...s}));$('#songTitle').value=song.title||'';$('#songGenre').value=song.genre||'';$('#songBpm').value=song.bpm||'';if($('#songStatus'))$('#songStatus').value=song.status||'Идея';if($('#songCover'))$('#songCover').value=song.cover||'';renderSections();showScreen('editor');$('#saveState').textContent='Сохранено'}
function songCard(s){const b=document.createElement('button');b.className='song-card';const date=new Date(s.updatedAt||Date.now()).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});b.innerHTML=`<span class="song-cover">♫</span><span class="song-info"><b></b><small></small></span><span class="chevron">›</span>`;b.querySelector('b').textContent=s.title||'Без названия';b.querySelector('small').textContent=`${s.status||'Идея'} · ${s.genre||'Без жанра'} · ${date}`;b.onclick=()=>openSong(s.id);return b}
async function renderSongs(){const root=$('#songList'),songs=(await all('songs')).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)),q=$('#songSearch').value.toLowerCase();root.innerHTML='';const filtered=songs.filter(s=>(s.title||'').toLowerCase().includes(q));if(!filtered.length){root.innerHTML='<div class="empty-state">Песен пока нет.<br>Создай свой первый проект.</div>';return}filtered.forEach(s=>root.appendChild(songCard(s)))}
async function renderRecent(){const root=$('#recentSongs');if(!root)return;const songs=(await all('songs')).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,3);root.innerHTML='';if(!songs.length){root.innerHTML='<div class="empty-state">Пока здесь пусто.<br>Создай первую песню.</div>';return}songs.forEach(s=>root.appendChild(songCard(s)))}
$('#songSearch').addEventListener('input',renderSongs);
$('#exportBtn').onclick=()=>{const s=getSong(),text=`${s.title}\n${s.genre||''} ${s.bpm?'· '+s.bpm+' BPM':''}\n\n`+s.sections.map(x=>`[${x.name}]\n${x.text}`).join('\n\n');const blob=new Blob([text],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=(s.title.replace(/[^\p{L}\p{N}-]+/gu,'-')||'song')+'.txt';a.click();URL.revokeObjectURL(url);toast('Текст экспортирован')};
$('#addIdeaBtn').onclick=async()=>{const text=$('#ideaInput').value.trim();if(!text){toast('Сначала запиши идею');return}await put('ideas',{id:uid(),text,createdAt:Date.now()});$('#ideaInput').value='';renderIdeas();toast('Идея сохранена')};
async function renderIdeas(){const root=$('#ideasList'),ideas=(await all('ideas')).sort((a,b)=>b.createdAt-a.createdAt);root.innerHTML='';if(!ideas.length){root.innerHTML='<div class="empty-state">Здесь будут твои строки и мысли.</div>';return}ideas.forEach(i=>{const el=document.createElement('div');el.className='idea-card';el.textContent=i.text;const sm=document.createElement('small');sm.textContent=new Date(i.createdAt).toLocaleString('ru-RU');el.appendChild(sm);root.appendChild(el)})}
$('#saveRhymeBtn').onclick=async()=>{const word=$('#rhymeWord').value.trim(),notes=$('#rhymeNotes').value.trim();if(!word||!notes){toast('Добавь слово и варианты');return}await put('rhymes',{id:uid(),word,notes,createdAt:Date.now()});$('#rhymeNotes').value='';renderRhymes();toast('Подборка сохранена')};
async function renderRhymes(){const root=$('#rhymeSaved'),items=(await all('rhymes')).sort((a,b)=>b.createdAt-a.createdAt);root.innerHTML='';items.forEach(x=>{const el=document.createElement('div');el.className='idea-card';const b=document.createElement('b');b.textContent=x.word+' — ';el.appendChild(b);el.append(document.createTextNode(x.notes));root.appendChild(el)})}

const learningCourses=[
{id:'rhyme',icon:'⌁',title:'Искусство рифмы',desc:'Созвучия, точность и неожиданные рифменные пары.',lessons:[
{title:'Что делает рифму точной',intro:'Рифма — это созвучие окончаний строк. Но сильная рифма не обязана быть очевидной: важны звучание, смысл и естественность фразы.',theory:['Слушай совпадение звуков, а не только букв.','Проверяй ударную гласную и звуки после неё.','Не жертвуй смыслом ради совпадения окончаний.'],example:'«огни — одни» звучит просто и ожидаемо. Иногда интереснее изменить всю конструкцию строки, чтобы рифма раскрывала мысль.',task:'Подбери к слову «тишина» пять вариантов созвучий. Затем выбери два самых естественных и составь с ними по одной строке.',hint:'Попробуй искать не только точные окончания: «глубина», «времена», «бездна» — оценивай и звучание, и смысл.'},
{title:'Внутренние рифмы',intro:'Внутренняя рифма появляется внутри строки, а не только в её конце. Она добавляет тексту музыкальность и помогает разнообразить флоу.',theory:['Не ставь созвучия в каждую фразу — оставляй воздух.','Распределяй рифмы так, чтобы их было удобно произносить.','Сначала добейся ясной мысли, потом усиливай звук.'],example:'«В городе гаснут огни, я ловлю тишину» — повтор звуков внутри фразы может связывать её части.',task:'Напиши две строки о ночном городе. В каждой попробуй использовать одно внутреннее созвучие.',hint:'Прочитай строки вслух. Если приходится неестественно менять ударение, упрости рифмовку.'},
{title:'Многосложные рифмы',intro:'Многосложная рифма объединяет несколько звуковых слогов. Она может звучать богаче, если фраза остаётся естественной.',theory:['Ищи совпадение нескольких слогов, а не одного окончания.','Сравнивай ритм и ударения в обоих словосочетаниях.','Избегай длинных конструкций, которые трудно произнести.'],example:'Полезно искать пары не только по одному слову, но и по коротким фразам с похожим звучанием.',task:'Придумай две пары созвучных словосочетаний из двух-трёх слогов и составь с одной парой четверостишие.',hint:'Сначала произнеси пары несколько раз в обычном темпе, затем попробуй прочитать их под ровный метроном.'}]},
{id:'lyrics',icon:'✎',title:'Написание текстов',desc:'От первой мысли до цельного куплета и истории.',lessons:[
{title:'Найди центральную мысль',intro:'Сильный текст обычно держится на одной понятной эмоции или мысли. Не пытайся рассказать обо всём сразу.',theory:['Сформулируй тему одним предложением.','Определи, что слушатель должен почувствовать.','Выбери конкретную ситуацию вместо общих слов.'],example:'Вместо «мне грустно» попробуй описать конкретную деталь: пустая кухня, знакомый маршрут или непрочитанное сообщение.',task:'Выбери тему будущей песни и сформулируй её центральную мысль одним предложением. Затем запиши три детали, которые помогут показать эту мысль.',hint:'Спроси себя: что произошло, где это происходит и какая маленькая деталь лучше всего передаёт настроение?'},
{title:'Показывай, а не объясняй',intro:'Образ помогает слушателю самому почувствовать эмоцию. Деталь часто работает сильнее, чем прямое объяснение.',theory:['Используй предметы, места, звуки и действия.','Избегай слишком общих фраз и готовых клише.','Оставляй слушателю пространство для собственного смысла.'],example:'«Я скучаю» сообщает чувство. «Твой стакан всё ещё стоит у окна» создаёт образ, который может передать это чувство.',task:'Возьми фразу «я скучаю» и перепиши её тремя способами через конкретные образы, не используя слова «скучаю» и «грусть».',hint:'Вспомни место, предмет или привычку, которая связана с этой эмоцией.'},
{title:'Собери куплет в историю',intro:'Куплет может развивать мысль: задать ситуацию, добавить детали и привести к выводу или повороту.',theory:['Начни с места или события.','Во второй части добавь новую информацию.','Заверши строкой, которая меняет взгляд на ситуацию или подводит к припеву.'],example:'Ситуация → деталь → внутренний конфликт → вывод. Это простая схема, а не обязательное правило.',task:'Напиши четыре строки: первая задаёт ситуацию, вторая добавляет деталь, третья показывает внутренний конфликт, четвёртая подводит к главной мысли.',hint:'Проверь, можно ли пересказать содержание куплета одним предложением. Если нет — возможно, в нём несколько разных тем.'}]},
{id:'flow',icon:'♫',title:'Флоу и ритмика',desc:'Ударения, паузы и естественная подача под бит.',lessons:[
{title:'Ритм и слоги',intro:'Флоу — это то, как слова располагаются во времени. Одинаковое количество слогов ещё не гарантирует одинаковое звучание.',theory:['Отмечай естественные ударения в словах.','Не перегружай строку словами.','Читай текст вслух в ровном темпе.'],example:'Попробуй прочитать одну строку медленно, затем быстрее. Если смысл теряется или язык заплетается, измени порядок слов.',task:'Напиши две короткие строки на одну тему. Прочитай каждую в одинаковом темпе и отметь места, где хочется сделать паузу.',hint:'Не ломай естественное произношение ради бита. Иногда лучше заменить слово, чем переносить ударение.'},
{title:'Паузы как часть музыки',intro:'Пауза — не пустота. Она может подчеркнуть важную мысль и дать слушателю время её почувствовать.',theory:['Ставь паузу перед ключевой фразой.','Не заполняй каждую долю словами.','Сравнивай варианты с паузой и без неё.'],example:'Прочитай фразу с короткой остановкой перед последними двумя словами. Часто именно они становятся смысловым акцентом.',task:'Возьми свой четверостишие и отметь в нём две паузы. Запиши, почему остановка усиливает именно эти места.',hint:'Попробуй оставить паузу после образа или перед неожиданным выводом.'},
{title:'Удобство исполнения',intro:'Хорошая строка должна не только выглядеть красиво на экране, но и удобно произноситься.',theory:['Проверяй текст голосом, а не только глазами.','Замечай трудные сочетания согласных.','Сохраняй ясность дикции и смысл.'],example:'Если строка постоянно сбивается при чтении, попробуй сократить её или заменить одно сложное слово.',task:'Выбери четыре строки своего текста. Прочитай их вслух и перепиши ту, на которой чаще всего сбиваешься.',hint:'Запиши голосовую заметку на телефон и послушай, где теряется естественный ритм.'}]},
{id:'melody',icon:'✧',title:'Мелодия и припев',desc:'Запоминающиеся хуки и сочетание рэпа с вокалом.',lessons:[
{title:'Одна главная фраза',intro:'Припев часто строится вокруг короткой фразы, которая выражает главную мысль песни.',theory:['Сформулируй суть песни коротко.','Используй слова, которые легко произнести и запомнить.','Не перегружай припев большим количеством идей.'],example:'Попробуй произнести главную фразу как обычную речь, затем напой её на нескольких нотах.',task:'Придумай три коротких варианта главной фразы для своей песни. Выбери ту, которую легче всего запомнить.',hint:'Хорошая фраза не обязана быть сложной. Важнее её эмоциональная точность и связь с темой.'},
{title:'Контраст куплета и припева',intro:'Контраст помогает припеву ощущаться как отдельный эмоциональный момент.',theory:['Куплет может быть более разговорным и детальным.','Припев часто делает мысль шире и проще.','Контраст создаётся ритмом, мелодией, плотностью слов и подачей.'],example:'Куплет рассказывает, что произошло; припев формулирует, что это значит для героя.',task:'Опиши настроение куплета тремя словами, а настроение припева — тремя другими. Затем придумай одну фразу, которая соединит их.',hint:'Попробуй сделать припев чуть короче и яснее куплета.'},
{title:'Найди мелодическую интонацию',intro:'Начать можно с естественной интонации речи. Не обязательно сразу придумывать сложную мелодию.',theory:['Произнеси фразу с разными эмоциональными оттенками.','Заметь, где голос естественно поднимается или опускается.','Запиши несколько вариантов голосовой заметкой.'],example:'Одна и та же фраза может звучать как вопрос, признание или уверенное решение — интонация меняет ощущение.',task:'Выбери одну строку и запиши три варианта её исполнения с разной интонацией. Отметь, какой лучше передаёт смысл.',hint:'Не оценивай голос по принципу «красиво или некрасиво». Сравнивай выразительность и соответствие эмоции.'}]},
{id:'structure',icon:'▤',title:'Строение песни',desc:'Логика композиции, переходы и развитие эмоции.',lessons:[
{title:'Из чего состоит песня',intro:'Структура помогает слушателю следить за развитием композиции. У песни нет единственной обязательной схемы.',theory:['Куплет раскрывает детали и историю.','Припев возвращает главную мысль.','Бридж может добавить новый взгляд или эмоциональный поворот.'],example:'Один из возможных вариантов: куплет → припев → куплет → припев → бридж → финальный припев.',task:'Набросай структуру своей будущей песни и подпиши, какую задачу выполняет каждая часть.',hint:'Если две части повторяют одну и ту же мысль, подумай, какую новую информацию может дать одна из них.'},
{title:'Переходы между частями',intro:'Переход должен помогать композиции двигаться дальше, а не просто соединять блоки текста.',theory:['Последняя строка куплета может подготовить припев.','Повторяющийся образ может связать разные части.','Музыкальная пауза тоже может стать переходом.'],example:'Вернись к образу из первой строки, но покажи, как изменилось отношение к нему к концу куплета.',task:'Напиши последнюю строку куплета и первую строку припева так, чтобы они были связаны одной мыслью.',hint:'Попробуй повторить одно ключевое слово или образ, но изменить его значение.'},
{title:'Редактура и финальная проверка',intro:'Первый вариант — материал для работы. Редактура помогает убрать лишнее и усилить точные строки.',theory:['Удали слова, которые не добавляют смысла или ритма.','Проверь, нет ли повторов одной мысли.','Прочитай весь текст вслух от начала до конца.'],example:'Сравни длинную строку с более короткой версией. Если смысл сохранился, а исполнение стало легче, сокращение сработало.',task:'Возьми восемь строк своего текста. Отметь одну самую сильную, одну лишнюю и одну, которую хочешь переписать. Объясни свой выбор.',hint:'Не удаляй необычную строку только потому, что она не похожа на привычную рифму. Сначала проверь её смысл и звучание.'}]}
];
let activeCourseId=null;
let lessonProgress=JSON.parse(localStorage.getItem('sw-learning-progress')||'{}');
let lessonDrafts=JSON.parse(localStorage.getItem('sw-learning-drafts')||'{}');
function saveLearningState(){localStorage.setItem('sw-learning-progress',JSON.stringify(lessonProgress));localStorage.setItem('sw-learning-drafts',JSON.stringify(lessonDrafts))}
function renderLearning(){
 const tracks=$('#learningTracks'),view=$('#lessonView');if(!tracks)return;
 const total=learningCourses.reduce((n,c)=>n+c.lessons.length,0),done=Object.keys(lessonProgress).filter(k=>lessonProgress[k]).length;
 $('#learningProgressText').textContent=`${done} из ${total} уроков`;
 $('#learningProgressBar').style.width=`${Math.min(100,done/total*100)}%`;
 tracks.hidden=!!activeCourseId;view.hidden=!activeCourseId;
 if(!activeCourseId){tracks.innerHTML='';learningCourses.forEach(c=>{const count=c.lessons.filter((_,i)=>lessonProgress[c.id+'-'+i]).length;const b=document.createElement('button');b.className='track-card';b.innerHTML=`<span class="track-icon">${c.icon}</span><span class="track-copy"><b>${c.title}</b><small>${c.desc}</small></span><span class="track-meta">${count}/${c.lessons.length} ›</span>`;b.onclick=()=>{activeCourseId=c.id;renderLearning()};tracks.appendChild(b)});return}
 const course=learningCourses.find(c=>c.id===activeCourseId);if(!course){activeCourseId=null;renderLearning();return}
 const content=$('#lessonContent');content.innerHTML='';
 const heading=document.createElement('div');heading.className='section-head';heading.innerHTML=`<h2>${course.title}</h2><span class="track-meta">${course.lessons.filter((_,i)=>lessonProgress[course.id+'-'+i]).length}/${course.lessons.length} пройдено</span>`;content.appendChild(heading);
 const list=document.createElement('div');list.className='lesson-list';
 course.lessons.forEach((l,i)=>{const key=course.id+'-'+i,b=document.createElement('button');b.className='lesson-item'+(lessonProgress[key]?' completed':'');b.innerHTML=`<span class="lesson-check">${lessonProgress[key]?'✓':'○'}</span><b>${i+1}. ${l.title}</b><small>15 мин ›</small>`;b.onclick=()=>openLesson(course.id,i);list.appendChild(b)});content.appendChild(list);
}
function openLesson(courseId,index){
 const course=learningCourses.find(c=>c.id===courseId),lesson=course.lessons[index],key=courseId+'-'+index,content=$('#lessonContent');
 content.innerHTML='';
 const card=document.createElement('article');card.className='lesson-card';
 const kicker=document.createElement('div');kicker.className='lesson-kicker';kicker.textContent=`${course.title.toUpperCase()} · УРОК ${index+1}`;
 const h=document.createElement('h2');h.textContent=lesson.title;
 const intro=document.createElement('p');intro.textContent=lesson.intro;
 card.append(kicker,h,intro);
 const th=document.createElement('h3');th.textContent='Разберём главное';card.appendChild(th);
 const ul=document.createElement('ul');lesson.theory.forEach(t=>{const li=document.createElement('li');li.textContent=t;ul.appendChild(li)});card.appendChild(ul);
 const eh=document.createElement('h3');eh.textContent='Пример';card.appendChild(eh);
 const ex=document.createElement('div');ex.className='lesson-example';ex.textContent=lesson.example;card.appendChild(ex);
 const taskHead=document.createElement('h3');taskHead.textContent='Твоя практика';card.appendChild(taskHead);
 const task=document.createElement('p');task.textContent=lesson.task;card.appendChild(task);
 const area=document.createElement('textarea');area.className='lesson-task';area.placeholder='Выполни задание здесь…';area.value=lessonDrafts[key]||'';area.addEventListener('input',()=>{lessonDrafts[key]=area.value;saveLearningState()});card.appendChild(area);
 const reviewBtn=document.createElement('button');reviewBtn.className='secondary lesson-review';reviewBtn.textContent='Разобрать ответ с офлайн-наставником';reviewBtn.onclick=()=>{if(!area.value.trim()){toast('Сначала напиши свой ответ');area.focus();return}$('#coachFocus').value='Общий разбор текста';$('#coachText').value=area.value;showScreen('learning');const result=localMentorReview(area.value,'Общий разбор текста',lesson.task+' · '+course.title+' · '+lesson.title);setCoachStatus('Разбор выполнен на устройстве. Текст никуда не отправлялся.');renderCoachAnswer(result);$('#coachResult').scrollIntoView({behavior:'smooth',block:'center'})};card.appendChild(reviewBtn);
 const reviewInfo=document.createElement('p');reviewInfo.className='muted tiny-note';reviewInfo.textContent='Проверка выполняется локально на этом устройстве.';card.appendChild(reviewInfo);
 const hintBtn=document.createElement('button');hintBtn.className='text-btn';hintBtn.textContent='Показать подсказку';card.appendChild(hintBtn);
 const hint=document.createElement('div');hint.className='lesson-hint';hint.hidden=true;hint.textContent=lesson.hint;hintBtn.onclick=()=>{hint.hidden=!hint.hidden;hintBtn.textContent=hint.hidden?'Показать подсказку':'Скрыть подсказку'};card.appendChild(hint);
 const actions=document.createElement('div');actions.className='lesson-actions';
 const doneBtn=document.createElement('button');doneBtn.className='primary';doneBtn.textContent=lessonProgress[key]?'Урок пройден ✓':'Отметить урок пройденным';doneBtn.onclick=()=>{if(!area.value.trim()){toast('Сначала выполни практическое задание');area.focus();return}lessonProgress[key]=true;saveLearningState();doneBtn.textContent='Урок пройден ✓';renderLearningProgressOnly();toast('Прогресс сохранён')};actions.appendChild(doneBtn);
 const nextBtn=document.createElement('button');nextBtn.className='secondary';nextBtn.textContent=index<course.lessons.length-1?'Следующий урок':'К направлениям';nextBtn.onclick=()=>index<course.lessons.length-1?openLesson(courseId,index+1):(activeCourseId=null,renderLearning());actions.appendChild(nextBtn);card.appendChild(actions);
 if(lessonProgress[key]){const status=document.createElement('div');status.className='lesson-done';status.textContent='✓ Этот урок уже отмечен как пройденный';card.appendChild(status)}
 content.appendChild(card);
}
function renderLearningProgressOnly(){const total=learningCourses.reduce((n,c)=>n+c.lessons.length,0),done=Object.keys(lessonProgress).filter(k=>lessonProgress[k]).length;$('#learningProgressText').textContent=`${done} из ${total} уроков`;$('#learningProgressBar').style.width=`${done/total*100}%`}
$('#backToLessons').onclick=()=>{activeCourseId=null;renderLearning()};


// Songwriter Mentor — rule-based offline mentor. No network requests or API keys.
const MENTOR_HISTORY_KEY='sw-offline-mentor-history';
const mentorKnowledge={
 'Рифмы и созвучия':'Сначала произнеси строки вслух. Сравнивай звучание от ударной гласной до конца слова, а не только последние буквы. Затем проверь, помогает ли рифма раскрыть мысль. Не подгоняй смысл под удобное окончание.',
 'Смысл и образы':'Выбери одну главную мысль строки. Замени общие слова конкретной деталью: предметом, местом, действием или ощущением. Сильный образ обычно можно представить, а не только понять.',
 'Флоу и ритмика':'Прочитай строки вслух в ровном темпе и отметь места естественных ударений. Если приходится ускоряться или ломать произношение, попробуй сократить строку или переставить слова. Без аудио и бита оценка ритма остаётся приблизительной.',
 'Припев и хук':'Припев обычно держится на одной ясной эмоции или мысли. Найди короткую фразу, которую легко запомнить, и проверь, не перегружена ли она деталями. Повтор может быть полезен, если каждый повтор усиливает смысл.',
 'Редактура строк':'Для каждой строки спроси: что она добавляет? Убирай слова, которые не меняют образ, смысл или ритм. Сохраняй необычные формулировки, если они точны для твоей истории.',
 'Общий разбор текста':'Работай слоями: сначала главная мысль, затем образы, после этого рифмы и только потом ритмика. Не пытайся исправить всё одновременно.'
};
function setCoachStatus(message,isError=false){const el=$('#coachStatus');if(el){el.textContent=message;el.classList.toggle('error',isError)}}
function renderCoachAnswer(text){const box=$('#coachResult');box.hidden=false;box.textContent=text;}
function getMentorHistory(){try{return JSON.parse(localStorage.getItem(MENTOR_HISTORY_KEY)||'[]')}catch(e){return []}}
function saveMentorHistory(item){const history=getMentorHistory();history.unshift(item);localStorage.setItem(MENTOR_HISTORY_KEY,JSON.stringify(history.slice(0,5)));renderMentorHistory()}
function renderMentorHistory(){const root=$('#mentorHistory');if(!root)return;const history=getMentorHistory();root.innerHTML='';if(!history.length){root.textContent='Здесь появятся твои последние разборы.';return}history.forEach(item=>{const b=document.createElement('button');b.type='button';b.className='mentor-history-item';const title=document.createElement('b');title.textContent=item.focus;const preview=document.createElement('small');preview.textContent=item.preview;const date=document.createElement('small');date.textContent=new Date(item.date).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});b.append(title,preview,date);b.onclick=()=>renderCoachAnswer(item.answer);root.appendChild(b)})}
function tokenizeWords(text){return (text.toLocaleLowerCase('ru').match(/[а-яёa-z']+/g)||[])}
function lineEndToken(line){const words=tokenizeWords(line);return words[words.length-1]||''}
function roughRhymeKey(word){const w=word.toLocaleLowerCase('ru').replace(/ё/g,'е');const m=w.match(/[аеёиоуыэюяaeiouy][а-яa-z']*$/i);return m?m[0]:w.slice(-3)}
function localMentorReview(raw,focus='Общий разбор текста',context=''){
 const text=raw.trim();if(!text)return 'Пока нечего разбирать. Добавь несколько строк или задай вопрос.';
 const isQuestion=/\?|как |почему |что такое|с чего начать|подскажи/i.test(text)&&text.split(/\s+/).length<35;
 if(isQuestion){const base=mentorKnowledge[focus]||mentorKnowledge['Общий разбор текста'];return `ОТВЕТ НА ВОПРОС\n${base}\n\nПОПРОБУЙ СЕЙЧАС\nПримени этот приём к двум строкам своей песни. Сначала сделай черновой вариант, затем прочитай его вслух и отметь, что изменилось.`}
 const lines=text.split(/\n+/).map(x=>x.trim()).filter(Boolean),words=tokenizeWords(text),unique=new Set(words),avg=lines.length?lines.reduce((n,l)=>n+tokenizeWords(l).length,0)/lines.length:0;
 const syllables=line=>((line.toLocaleLowerCase('ru').match(/[аеёиоуыэюяaeiouy]+/g)||[]).length);const syllableCounts=lines.map(syllables),syllableSpread=syllableCounts.length?Math.max(...syllableCounts)-Math.min(...syllableCounts):0;
 const endMap=new Map();lines.forEach((line,i)=>{const end=lineEndToken(line);if(end){const key=roughRhymeKey(end);if(!endMap.has(key))endMap.set(key,[]);endMap.get(key).push({line:i+1,end})}});
 const pairs=[...endMap.values()].filter(x=>x.length>1).flat();
 const repeated=[...new Set(words.filter((w,i)=>words.indexOf(w)!==i&&w.length>3))].slice(0,6);
 const filler=['очень','просто','просто','вроде','как-то','будто','снова','опять','yeah','baby','любовь'];
 const fillers=[...new Set(words.filter(w=>filler.includes(w)))].slice(0,5);
 const notes=[];
 if(lines.length>=2)notes.push(`Структура: ${lines.length} строк, примерно ${avg.toFixed(1)} слова на строку. Это помогает увидеть длину, но само по себе не определяет музыкальный ритм.`);
 if(lines.length>=2){notes.push(`Примерная длина строк по гласным: ${syllableCounts.join(' / ')} слогов. Это ориентир, а не точная метрическая разметка.`);if(syllableSpread>=4)notes.push('Длина строк заметно различается. Проверь, удобно ли произносить их на одном музыкальном рисунке; возможно, длинную строку стоит разбить или сократить.');}
 else notes.push('Пока одна строка. Для разбора рифмовки и развития мысли добавь ещё 2–4 строки.');
 if(pairs.length)notes.push(`Есть повторяющиеся приблизительные окончания: ${pairs.map(x=>`«${x.end}» (строка ${x.line})`).join(', ')}. Это подсказка по написанию, не точная фонетическая оценка.`);
 else notes.push('Явных повторяющихся окончаний по локальному алгоритму не обнаружено. Проверь рифмы на слух: ударение и произношение важнее буквенного совпадения.');
 if(repeated.length)notes.push(`Повторяются слова: ${repeated.join(', ')}. Проверь, работают ли повторы как художественный приём или их стоит разнообразить.`);
 if(fillers.length)notes.push(`Есть слова, которые иногда ослабляют строку: ${fillers.join(', ')}. Проверь, каждое ли из них нужно именно здесь.`);
 if(unique.size/Math.max(words.length,1)<.62&&words.length>10)notes.push('Лексика заметно повторяется. Можно поискать более точные глаголы и конкретные детали, не заменяя слова только ради разнообразия.');
 const focusTip=mentorKnowledge[focus]||mentorKnowledge['Общий разбор текста'];
 const task=focus==='Рифмы и созвучия'?'Выбери две соседние строки. Прочитай их вслух, проверь ударные гласные в окончаниях и попробуй один вариант с более точным созвучием.':focus==='Смысл и образы'?'Выбери одну общую фразу и перепиши её через конкретную деталь: место, предмет, действие или ощущение.':focus==='Флоу и ритмика'?'Прочитай текст вслух под ровный метроном или бит. Отметь строку, где сбивается дыхание, и попробуй сократить её.':focus==='Припев и хук'?'Сформулируй главную мысль припева в одной короткой фразе. Проверь, легко ли её повторить и запомнить.':focus==='Редактура строк'?'Отметь одну сильную строку, одну лишнюю и одну требующую доработки. Объясни себе почему.':'Выбери самую важную строку и объясни, какую мысль или эмоцию она несёт. Затем усили один образ, не меняя замысел.';
 return `РАЗБОР ОТ SONGWRITER MENTOR\nЛокальный анализ · ${focus}\n\nЧТО ВИЖУ\n${notes.map((x,i)=>`${i+1}. ${x}`).join('\n')}\n\nПРИЁМ ДЛЯ РАБОТЫ\n${focusTip}\n\nОДНО СЛЕДУЮЩЕЕ ЗАДАНИЕ\n${task}${context?`\n\nКОНТЕКСТ УРОКА\n${context}`:''}\n\nВажно: это офлайн-анализ по правилам и словарным признакам, а не нейросеть. Он не слышит исполнение и может не распознать смысловые или фонетические нюансы. Окончательное решение — за автором.`;
}
function askCoach(text,focus='Общий разбор текста',context=''){
 if(!text.trim()){setCoachStatus('Добавь несколько строк или задай вопрос наставнику.',true);return}
 const answer=localMentorReview(text,focus,context);renderCoachAnswer(answer);setCoachStatus('Готово. Разбор выполнен на этом устройстве — текст не отправлялся в интернет.');saveMentorHistory({focus,preview:text.slice(0,100),answer,date:Date.now()});
}
$('#coachSendBtn').onclick=()=>askCoach($('#coachText').value,$('#coachFocus').value);
$('#analyzeSongBtn').onclick=()=>{const song=getSong();const text=song.sections.map(x=>`[${x.name}]\n${x.text}`).join('\n\n').trim();if(!text){toast('Сначала добавь текст песни');return}$('#coachText').value=`Название: ${song.title}\nЖанр: ${song.genre||'не указан'}\nТемп: ${song.bpm||'не указан'} BPM\n\n${text}`;$('#coachFocus').value='Общий разбор текста';showScreen('learning');setTimeout(()=>{askCoach($('#coachText').value,$('#coachFocus').value);$('#coachResult').scrollIntoView({behavior:'smooth',block:'center'})},80)};
$('#clearMentorHistory').onclick=()=>{localStorage.removeItem(MENTOR_HISTORY_KEY);renderMentorHistory();toast('История разборов очищена')};
renderMentorHistory();

$('#settingsBtn').onclick=()=>showScreen('settings');

// Songwriter Studio 3.0 — local author profile and complete portable backup.
const STYLE_KEY='sw-author-style';
function loadAuthorStyle(){try{const v=JSON.parse(localStorage.getItem(STYLE_KEY)||'{}');$('#styleGenres').value=v.genres||'';$('#styleThemes').value=v.themes||'';$('#styleMood').value=v.mood||'';$('#styleWords').value=v.words||''}catch(e){}}
$('#saveStyleBtn').onclick=()=>{const v={genres:$('#styleGenres').value.trim(),themes:$('#styleThemes').value.trim(),mood:$('#styleMood').value.trim(),words:$('#styleWords').value.trim(),updatedAt:Date.now()};localStorage.setItem(STYLE_KEY,JSON.stringify(v));toast('Твой творческий профиль сохранён')};
loadAuthorStyle();
const BACKUP_STORES=['songs','ideas','rhymes','beats','recordings','versions'];
const BACKUP_KEYS=['sw-learning-progress','sw-learning-drafts','sw-offline-mentor-history',STYLE_KEY];
function blobToDataURL(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)})}
function dataURLToBlob(data){const parts=data.split(',');const mime=(parts[0].match(/data:([^;]+)/)||[])[1]||'application/octet-stream';const binary=atob(parts[1]||'');const bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return new Blob([bytes],{type:mime})}
async function exportBackup(){const payload={format:'songwriter-studio-backup',version:1,appVersion:'3.0.1',createdAt:new Date().toISOString(),stores:{},local:{}};for(const name of BACKUP_STORES){payload.stores[name]=await all(name);for(const row of payload.stores[name]){for(const key of ['blob'])if(row[key] instanceof Blob)row[key]={__blob:true,data:await blobToDataURL(row[key])}}}for(const key of BACKUP_KEYS){const value=localStorage.getItem(key);if(value!==null)payload.local[key]=value}const blob=new Blob([JSON.stringify(payload)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='songwriter-studio-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);toast('Резервная копия создана')}
$('#exportBackupBtn').onclick=()=>exportBackup().catch(e=>{console.error(e);toast('Не удалось создать копию')});
$('#importBackupInput').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{const payload=JSON.parse(await file.text());if(payload.format!=='songwriter-studio-backup'||!payload.stores)throw new Error('Неверный формат копии');if(!confirm('Заменить текущие песни, идеи, рифмы и аудиозаписи данными из этой копии?'))return;for(const name of BACKUP_STORES){const rows=Array.isArray(payload.stores[name])?payload.stores[name]:[];await new Promise((resolve,reject)=>{const tx=db.transaction(name,'readwrite'),os=tx.objectStore(name);os.clear();for(const row of rows){const copy={...row};for(const key of ['blob'])if(copy[key]?.__blob)copy[key]=dataURLToBlob(copy[key].data);os.put(copy)}tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}for(const key of BACKUP_KEYS){if(Object.prototype.hasOwnProperty.call(payload.local||{},key))localStorage.setItem(key,payload.local[key]);else localStorage.removeItem(key)}lessonProgress=JSON.parse(localStorage.getItem('sw-learning-progress')||'{}');lessonDrafts=JSON.parse(localStorage.getItem('sw-learning-drafts')||'{}');currentSongId=null;sections=[];loadAuthorStyle();await renderRecent();await renderSongs();renderLearning();renderMentorHistory();toast('Данные восстановлены из копии')}catch(err){console.error(err);toast('Не удалось прочитать резервную копию')}finally{e.target.value=''}};

$('#clearDataBtn').onclick=async()=>{if(!confirm('Удалить все песни, идеи и подборки рифм с этого устройства? Прогресс обучения и история наставника останутся. Это действие нельзя отменить.'))return;for(const n of ['songs','ideas','rhymes','beats','recordings','versions'])await new Promise(r=>{const q=db.transaction(n,'readwrite').objectStore(n).clear();q.onsuccess=r});currentSongId=null;sections=[];renderRecent();toast('Локальные данные удалены')};
$$('.quick-card').forEach(b=>b.onclick=()=>{const a=b.dataset.action;if(a==='new')createSong();else showScreen(a==='library'?'library':(a==='ideas'||a==='rhymes'?'studio':a))});
$('#editQuickBtn').onclick=()=>toast('Панель быстрого доступа можно настроить в следующем обновлении');

// Songwriter Studio 2.0 — расширенная локальная студия.
function setStudioPanel(name){
 $$('.studio-panel').forEach(p=>p.hidden=true);
 const target=$('#'+(name==='ideas'?'studio':name)+'Panel');if(target)target.hidden=false;
 if(name==='ideas')renderIdeas();if(name==='rhymes')renderRhymes();if(name==='beats')renderBeats();if(name==='record')renderRecordings();if(name==='archive')renderArchive();if(name==='stats')renderStats();
}
$$('[data-panel]').forEach(b=>b.onclick=()=>setStudioPanel(b.dataset.panel));
async function renderStudio(){setStudioPanel('ideas');const songs=await all('songs'),ideas=await all('ideas');$('#studioStats').innerHTML=`<div><b>${songs.length}</b><small>песен</small></div><div><b>${ideas.length}</b><small>идей</small></div><div><b>${songs.filter(s=>s.status==='Готова').length}</b><small>готово</small></div>`}
// Offline bilingual rhyme workshop. Curated families + approximate spelling/sound matching.
const rhymeFamilies={
 ru:{
 'овь':['кровь','вновь','бровь','морковь','свекровь'], 'ина':['тишина','глубина','вина','весна','страна','волна','луна','стена','равнина','долина','картина','причина','машина','витрина','паутина','вершина','пружина','половина'],
 'ота':['пустота','высота','темнота','простота','красота','частота','доброта','суета','мечта','черта'], 'ьба':['судьба','мольба','ходьба','борьба','служба','дружба'], 'ода':['вода','свобода','погода','природа','невзгода','порода'],
 'ова':['снова','слова','права','трава','голова','основа','обнова'], 'оса':['голоса','полоса','роса','оса','коса','гроза'], 'ать':['опять','понять','терять','летать','мечтать','молчать','кричать','дышать','держать','сказать','искать','бежать','мешать','решать','писать','считать','читать','играть','обнять','принять','узнать','создать','связать','сиять','влиять','стоять'],
 'ить':['любить','забыть','говорить','уходить','приходить','простить','хранить','ценить','дарить','творить'], 'ние':['сомнение','мгновение','вдохновение','движение','прощение','забвение','сравнение','стремление','спасение','значение','решение'], 'ния':['желания','расстояния','воспоминания','обещания','признания','касания','страдания','здания','молчания'],
 'ень':['тень','день','лень','олень','ремень','ступень','мишень','осень'], 'ой':['тобой','собой','покой','герой','живой','иной','родной','больной','стальной','золотой','молодой','пустой','порой','горой','игрой','зарёй','землёй','волной','тишиной'],
 'ом':['дом','потом','вдвоём','огнём','днём','дождём','плечом','мостом','листом'], 'ах':['глазах','небесах','голосах','адресах','полюсах','часах','шагах','берегах'], 'ей':['дверей','морей','огней','людей','теней','ночей','путей','новостей'],
 'ук':['звук','вдруг','вокруг','друг','стук','лук','испуг'], 'ар':['пожар','удар','кошмар','базар','экземпляр','янтарь'], 'ица':['лица','граница','столица','единица','страница','ресницы','птица','спица'], 'ы':['мечты','цветы','мосты','листы','следы','черты','посты','холсты']
 },
 en:{
 'ove':['love','dove','above','glove','shove'], 'ight':['night','light','sight','flight','bright','tonight','midnight','right','write'], 'ay':['day','away','stay','way','say','play','gray','pray','display'],
 'ame':['flame','name','same','game','frame','shame'], 'ore':['more','door','before','shore','floor','restore'], 'air':['care','air','there','where','share','stare','prayer'],
 'eart':['heart','start','part',' apart','art'], 'ime':['time','rhyme','climb','chime','prime','crime'], 'own':['down','town','crown','sound','around'], 'end':['end','friend',' again','pretend','defend'],
 'ee':['free','see','me','be','dream','believe'], 'old':['cold','hold','told','gold','fold'], 'ain':['rain','pain','again','remain','chain','train'], 'ell':['tell','well','fell','shell','spell'],
 'ace':['place','face','space','chase','grace'], 'ove2':['move','prove','groove','remove'], 'ear':['fear','near','clear','year','tear'], 'one':['alone','known','stone','phone','grown']
 }
};
// Расширенный встроенный словарь. Это фонетические семейства-подсказки, не гарантия идеальной рифмы.
const expandedRhymeFamilies={ru:{
'аза':['глаза','гроза','слеза','бирюза','стрекоза','фраза','база','фаза','зараза','отказа','приказа','рассказа'],
'оза':['роза','берёза','угроза','мороза','прогноза','заноза'],
'еса':['небеса','чудеса','голоса','полоса','роса','коса','гроза'],
'ина':['тишина','глубина','вина','страна','волна','луна','стена','равнина','долина','картина','причина','машина','витрина','паутина','вершина','пружина','половина','трясина','балерина'],
'ота':['пустота','высота','темнота','простота','красота','частота','доброта','суета','зевота','работа','мота'],
'ода':['вода','погода','свобода','природа','невзгода','порода','ода'],
'ова':['голова','трава','права','дрова','молва','канва','сова','основа','слова','обнова'],
'ово':['слово','снова','готово','основа','обнова','здорово','сурово'],
'ость':['новость','скорость','смелость','нежность','верность','гордость','молодость','злость','слабость','радость','святость','жалость','усталость','ревность','ценность','целостность'],
'ение':['движение','сомнение','мгновение','вдохновение','прощение','забвение','сравнение','стремление','спасение','значение','решение','рождение','сражение','сближение','падение','спасение'],
'ания':['желания','расстояния','воспоминания','обещания','признания','касания','страдания','молчания','дыхания','прощания','колебания','ожидания'],
'ень':['тень','день','лень','олень','ремень','ступень','мишень','осень','степень','сирень'],
'арь':['янтарь','фонарь','словарь','государь','сентябрь','декабрь','календарь','бунтарь','секретарь'],
'ар':['пожар','удар','кошмар','базар','экземпляр','товар','угар','навар','дар','пар'],
'ор':['разговор','узор','простор','напор','прибор','топор','коридор','дозор','мотор','актёр','костёр'],
'ой':['тобой','собой','покой','герой','живой','иной','родной','больной','стальной','золотой','молодой','пустой','порой','горой','игрой','зарёй','землёй','волной','тишиной','весной'],
'ей':['дверей','морей','огней','людей','теней','ночей','путей','новостей','друзей','полей','дней','огней'],
'ом':['дом','потом','вдвоём','огнём','днём','дождём','плечом','мостом','листом','ртом','путём','живьём'],
'ам':['шагам','словам','ветрам','мирам','голосам','глазам','берегам','мечтам','городам','письмам','годам'],
'ах':['глазах','небесах','голосах','адресах','часах','шагах','берегах','слезах','чудесах'],
'ях':['краях','огнях','друзьях','морях','полях','путях','днях','корнях'],
'ами':['огнями','друзьями','краями','морями','полями','словами','мечтами','ветрами','слезами','глазами'],
'ать':['опять','понять','терять','летать','мечтать','молчать','кричать','дышать','держать','сказать','искать','бежать','мешать','решать','писать','считать','читать','играть','обнять','принять','узнать','создать','связать','сиять','влиять','стоять','прощать','начать','встречать','скучать','звучать'],
'ить':['любить','забыть','говорить','уходить','приходить','простить','хранить','ценить','дарить','творить','молчить','звонить','победить','проводить','впустить','отпустить'],
'уть':['уснуть','вернуть','обмануть','тонуть','рвануть','махнуть','затянуть','шепнуть','рискнуть','свернуть','погаснуть'],
'ала':['пропала','устала','искала','ждала','молчала','сказала','убежала','узнала','теряла','позвала'],
'или':['любили','забыли','уходили','говорили','хранили','простили','ценили','дарили','проводили'],
'ало':['звучало','летало','сияло','дышало','мечтало','молчало','кричало','исчезало'],
'ает':['тает','летает','мечтает','скучает','прощает','встречает','замечает','обещает','отвечает'],
'ыла':['была','жила','любила','хранила','забыла','простила','уходила','говорила','дарила'],
'ого':['дорогого','родного','чужого','такого','простого','живого','смешного','большого','святого'],
'ому':['любому','родному','живому','молодому','одному','самому','земному','ночному'],
'ица':['лица','граница','столица','единица','страница','ресницы','птица','спица','зарница'],
'ак':['пустяк','маяк','сквозняк','рыбак','дурак','знак','мрак','бардак','пустяк'],
'ы':['мечты','цветы','мосты','листы','следы','черты','посты','холсты','кресты','зонты','хвосты'],
'и':['огни','дожди','люди','следи','жди','впереди','внутри','одни','дни','пути']
},en:{
'ove':['love','dove','above','glove','shove'], 'ight':['night','light','sight','flight','bright','tonight','midnight','right','write','tight','height','delight','moonlight','starlight'],
'ay':['day','away','stay','way','say','play','gray','pray','display','today','decay','relay','delay','runaway'],
'ame':['flame','name','same','game','frame','shame','became','aim'], 'ore':['more','door','before','shore','floor','restore','ignore','explore','adore'],
'air':['care','air','there','where','share','stare','prayer','fair','despair','repair'], 'eart':['heart','start','part','art','smart','apart','chart'],
'ime':['time','rhyme','climb','chime','prime','crime','sublime','lifetime'], 'own':['down','town','crown','known','grown','shown','thrown','renown','downtown'],
'end':['end','friend','pretend','defend','again','weekend','depend','blend','send'], 'ee':['free','see','me','be','dream','believe','relieve','key','three','tree'],
'old':['cold','hold','told','gold','fold','bold','sold','controlled'], 'ain':['rain','pain','again','remain','chain','train','plain','insane','explain'],
'ell':['tell','well','fell','shell','spell','hell','dwell','farewell'], 'ace':['place','face','space','chase','grace','embrace','trace','replace'],
'ove2':['move','prove','groove','remove','improve'], 'ear':['fear','near','clear','year','tear','appear','disappear','sincere'],
'ound':['sound','around','ground','found','bound','round','underground'], 'ake':['break','wake','take','make','fake','shake','mistake','awake'],
'ow':['know','show','go','flow','slow','glow','below','although'], 'ood':['good','could','would','stood','hood','understood'],
'ine':['shine','line','fine','mine','sign','design','divine','define'], 'ust':['trust','dust','must','just','adjust','discuss'],
'ire':['fire','desire','higher','wire','inspire','entire','retire'], 'ation':['creation','station','nation','vibration','relation','temptation','destination','celebration'],
'usion':['illusion','confusion','conclusion','delusion','fusion'], 'ate':['late','fate','wait','create','relate','escape'],
'ee2':['memory','melody','remedy','energy','enemy'], 'air2':['nightmare','daycare','somewhere','nowhere','elsewhere']
}};
Object.keys(expandedRhymeFamilies).forEach(lang=>Object.entries(expandedRhymeFamilies[lang]).forEach(([ending,words])=>{rhymeFamilies[lang][ending]=[...(rhymeFamilies[lang][ending]||[]),...words];}));

const rhymePhrases={
 ru:{'любовь':['без лишних слов','и всё равно','снова в окно','среди миров','не найти покров'],'тишина':['где нас нет вчера','до самого утра','внутри меня'],'мечта':['моя высота','сквозь города','с чистого листа'],'боль':['не моя роль','уйти домой','побыть собой']},
 en:{'love':['rise above','all I was dreaming of','never enough','stars up above'],'night':['city lights','out of sight','stay all night','chasing the light'],'forever':['together','light as a feather','through any weather'],'heart':['world apart','a brand new start','written in the stars']}
};
const normalize=(w,lang)=>lang==='en'?w.toLowerCase().replace(/[^a-z']/g,''):w.toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^а-я]/g,'');
function detectRhymeLanguage(raw){return /[a-z]/i.test(raw)&&!/[а-яё]/i.test(raw)?'en':'ru'}
function rhymeTail(w,lang){const v=lang==='en'?/[aeiouy][a-z']*$/:/[аеёиоуыэюя][а-я]*$/;const m=w.match(v);return m?m[0]:w.slice(-2)}
function phoneticScore(a,b,lang){const ta=rhymeTail(a,lang),tb=rhymeTail(b,lang);let score=0;if(ta===tb)score+=7;else if(ta.slice(-3)===tb.slice(-3))score+=5;else if(ta.slice(-2)===tb.slice(-2))score+=3;else if(ta.slice(-1)===tb.slice(-1))score+=1;
 const ca=a.slice(-2),cb=b.slice(-2);if(ca===cb)score+=3;if(a.slice(-3)===b.slice(-3))score+=4;return score}
const allRhymeWords={ru:[...new Set(Object.values(rhymeFamilies.ru).flat().map(x=>normalize(x,'ru')))],en:[...new Set(Object.values(rhymeFamilies.en).flat().map(x=>normalize(x,'en')))]};
let selectedRhymes=[];

function renderRhymeChoices(groups){
 const root=$('#rhymeSuggestions');root.innerHTML='';selectedRhymes=[];$('#addSelectedRhymes').disabled=true;
 const sections=[
  ['СИЛЬНЫЕ РИФМЫ · '+groups.exact.length,groups.exact.slice(0,50)],
  ['МНОГОСЛОЖНЫЕ СОЗВУЧИЯ · '+groups.multi.length,groups.multi.slice(0,50)],
  ['ПРИБЛИЖЁННЫЕ СОЗВУЧИЯ · '+groups.near.length,groups.near.slice(0,50)],
  ['РИФМЫ К ФРАЗЕ · '+groups.phrases.length,groups.phrases.slice(0,40)]
 ];
 if(!sections.some(x=>x[1].length)){root.textContent='Подходящих вариантов пока нет. Попробуй другую формулировку или выбери другой язык.';return}
 sections.forEach(([title,arr])=>{if(!arr.length)return;const h=document.createElement('div');h.className='rhyme-group-title';h.textContent=title;root.appendChild(h);arr.forEach(item=>{const b=document.createElement('button');b.type='button';b.className='rhyme-chip';b.textContent=item.word;b.setAttribute('aria-pressed','false');b.title=(item.lang==='en'?'English':'Русский')+' · '+(item.note||'фонетическая подсказка');b.onclick=()=>{const i=selectedRhymes.indexOf(item.word);if(i>=0){selectedRhymes.splice(i,1);b.classList.remove('selected');b.setAttribute('aria-pressed','false')}else{selectedRhymes.push(item.word);b.classList.add('selected');b.setAttribute('aria-pressed','true')}$('#addSelectedRhymes').disabled=!selectedRhymes.length};root.appendChild(b)})});
}
function syllableParts(word,lang){
 const clean=normalize(word,lang);
 const vowel=lang==='en'?/[aeiouy]+/g:/[аеёиоуыэюя]+/g;
 return clean.match(vowel)||[];
}
function multiTail(word,lang){
 const clean=normalize(word,lang), parts=syllableParts(clean,lang);
 if(!parts.length)return clean.slice(-4);
 const last=parts.slice(-2).join('');
 const lastVowel=parts[parts.length-1];
 const at=clean.lastIndexOf(lastVowel);
 return clean.slice(Math.max(0,at-(parts.length>1?Math.max(1,parts[parts.length-2].length):0)));
}
function multiScore(a,b,lang){
 const x=multiTail(a,lang),y=multiTail(b,lang);
 if(x===y)return 10;
 let n=0;while(n<Math.min(x.length,y.length)&&x[x.length-1-n]===y[y.length-1-n])n++;
 let score=n>=4?8:n===3?6:n===2?4:n===1?2:0;
 const sx=syllableParts(a,lang).length,sy=syllableParts(b,lang).length;
 if(Math.abs(sx-sy)<=1)score+=2;
 return score;
}
function findRhymeGroups(raw){
 const mode=$('#rhymeLanguage')?.value||'auto';
 const detected=detectRhymeLanguage(raw);
 const langs=mode==='both'?['ru','en']:[mode==='auto'?detected:mode];
 const tokens=raw.trim().split(/\s+/).filter(Boolean);
 const lastRaw=tokens[tokens.length-1]||raw;
 const exact=[],multi=[],near=[],phrases=[];
 langs.forEach(lang=>{
  const word=normalize(lastRaw,lang);if(!word)return;
  const families=rhymeFamilies[lang];
  const family=Object.entries(families).filter(([k])=>word.endsWith(k)).flatMap(([,v])=>v).map(x=>normalize(x,lang));
  const unique=[...new Set(family)].filter(x=>x!==word);
  unique.forEach(x=>exact.push({word:x,lang,note:'словарное семейство'}));
  const pool=allRhymeWords[lang].filter(x=>x!==word&&!unique.includes(x));
  pool.map(x=>({word:x,lang,score:multiScore(word,x,lang)}))
   .filter(x=>x.score>=6).sort((a,b)=>b.score-a.score)
   .slice(0,100).forEach(x=>multi.push({...x,note:'совпадение звучания нескольких слогов'}));
  pool.map(x=>({word:x,lang,score:phoneticScore(word,x,lang)}))
   .filter(x=>x.score>=3).sort((a,b)=>b.score-a.score)
   .slice(0,100).forEach(x=>near.push({...x,note:'приблизительное созвучие'}));
  (rhymePhrases[lang][word]||[]).forEach(x=>phrases.push({word:x,lang,note:'готовая фраза'}));
  // Build phrase-level options from the final word's rhyme candidates.
  // Keep the user's cadence cue (preposition/pronoun) when a safe simple frame is recognized.
  const prefix=tokens.slice(0,-1).join(' ').toLocaleLowerCase();
  const candidates=[...unique,...pool.filter(x=>multiScore(word,x,lang)>=6).slice(0,40)];
  const frames=lang==='ru'
   ? (/(?:^|\s)в\s+(моих|твоих|своих|этих|тех)$/i.test(prefix)?['в моих','в твоих','в этих','в чужих']:
      /(?:^|\s)(мне|тебе|себе)$/i.test(prefix)?['мне','тебе','себе']:
      /(?:^|\s)(без|из|до|для|среди)$/i.test(prefix)?[prefix.split(/\s+/).slice(-1)[0]]:[])
   : (/\b(in|within|under|through)$/i.test(prefix)?[prefix.split(/\s+/).slice(-1)[0]]:[]);
  frames.forEach(frame=>candidates.slice(0,30).forEach(x=>phrases.push({word:frame+' '+x,lang,note:'вариант с сохранением ритмической рамки'})));
  // A phrase query is evaluated by its final word and surfaced as such.
 });
 const dedupe=a=>[...new Map(a.map(x=>[x.word.toLocaleLowerCase(),x])).values()];
 return {exact:dedupe(exact),multi:dedupe(multi).slice(0,100),near:dedupe(near).slice(0,100),phrases:dedupe(phrases).slice(0,100)};
}

function analyzeQuatrain(raw){
 const lines=raw.split(/\n/).map(x=>x.trim()).filter(Boolean).slice(0,4);
 if(lines.length!==4)return {error:'Нужно ровно четыре непустые строки.'};
 const lang=detectRhymeLanguage(lines.join(' '));
 const endings=lines.map(line=>{
  const words=line.split(/\s+/),last=normalize(words[words.length-1]||'',lang);
  const info=stressInfo(last,lang);
  return {word:words[words.length-1]||'',key:phoneticKey(last,lang),tail:rhymeTail(last,lang),syllables:words.reduce((n,w)=>n+syllableParts(w,lang).length,0),stress:info.stress,stressKnown:info.known};
 });
 const pair=(a,b)=>{
  const x=endings[a],y=endings[b];
  if(!x.key||!y.key)return 0;
  let sc=phoneticScore(x.key,y.key,lang);
  const ea=stressedEnding(x.word,lang),eb=stressedEnding(y.word,lang);
  if(ea&&eb)sc+=ea===eb?5:-2;
  return sc;
 };
 const patterns={AABB:[[0,1],[2,3]],ABAB:[[0,2],[1,3]],ABBA:[[0,3],[1,2]],AAAA:[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]]};
 const scores=Object.entries(patterns).map(([name,pairs])=>({name,score:pairs.reduce((n,[a,b])=>n+pair(a,b),0)/pairs.length})).sort((a,b)=>b.score-a.score);
 const groups=[];
 for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)if(pair(i,j)>=7)groups.push([i,j]);
 const syllables=endings.map(x=>x.syllables),avg=syllables.reduce((a,b)=>a+b,0)/4;
 const variance=syllables.reduce((n,x)=>n+Math.pow(x-avg,2),0)/4;
 const internal=lines.map(line=>{
  const words=line.split(/\s+/).map(w=>normalize(w,lang)).filter(w=>syllableParts(w,lang).length);
  const hits=[];
  for(let i=0;i<words.length;i++)for(let j=i+1;j<words.length;j++){
   if(Math.min(syllableParts(words[i],lang).length,syllableParts(words[j],lang).length)>0&&phoneticScore(words[i],words[j],lang)>=7)hits.push([words[i],words[j]]);
  }
  return hits;
 });
 return {lines,lang,endings,scores,groups,syllables,avg,variance,internal};
}

$('#buildLinesBtn').onclick=()=>{
 const root=$('#lineBuilderResults');root.innerHTML='';
 const thought=$('#lineThoughtInput').value.trim();
 const target=$('#lineEndingInput').value.trim();
 if(!thought){root.textContent='Сначала запиши свою мысль — хотя бы несколькими словами.';return}
 const lang=target?detectRhymeLanguage(target):detectRhymeLanguage(thought);
 const seed=target||thought.split(/\s+/).filter(Boolean).slice(-1)[0];
 const groups=findRhymeGroups(seed);
 const options=[...groups.exact,...groups.multi,...groups.near]
  .filter(x=>x.word&&x.word!==normalize(seed,lang))
  .slice(0,24);
 if(!options.length){root.textContent='Не нашёл подходящих вариантов. Попробуй другое конечное слово.';return}
 const intro=thought.replace(/[.!?…]+$/,'');
 const templates=[
  w=>`${intro} — и снова ${w}`,
  w=>`${intro}, растворяясь среди ${w}`,
  w=>`${intro}, но я иду сквозь ${w}`,
  w=>`${intro} — между памятью и ${w}`,
  w=>`${intro}, оставив за спиной ${w}`,
  w=>`${intro}, пока над нами ${w}`
 ];
 const title=document.createElement('p');title.className='analysis-summary';title.textContent='Заготовки для твоей мысли · выбери и доработай';root.appendChild(title);
 options.forEach((item,i)=>{
  const card=document.createElement('div');card.className='verse-line';
  const line=document.createElement('span');line.textContent=templates[i%templates.length](item.word);
  const meta=document.createElement('small');meta.textContent=item.word+' · '+(item.note||'созвучие')+' · '+(item.lang==='en'?'English':'Русский');
  const btn=document.createElement('button');btn.type='button';btn.className='secondary';btn.textContent='Добавить в мои варианты';
  btn.onclick=()=>{const notes=$('#rhymeNotes');notes.value+=(notes.value?'\n':'')+line.textContent;};
  card.append(line,meta,btn);root.appendChild(card);
 });
 const note=document.createElement('p');note.className='muted smallprint';note.textContent='Это творческие заготовки, а не готовые авторские строки. Проверяй смысл, естественность и ритм, меняй формулировки под собственную подачу.';root.appendChild(note);
};

$('#analyzeVerseBtn').onclick=()=>{
 const result=$('#verseAnalysisResult');result.innerHTML='';
 const report=analyzeQuatrain($('#rhymeVerseInput').value);
 if(report.error){result.textContent=report.error;return}
 const heading=document.createElement('p');heading.className='analysis-summary';heading.textContent='Предполагаемая схема: '+report.scores[0].name+' · уверенность ограниченная';result.appendChild(heading);
 const list=document.createElement('div');list.className='verse-lines';
 report.lines.forEach((line,i)=>{
  const row=document.createElement('div');row.className='verse-line';
  const text=document.createElement('span');text.textContent=(i+1)+'. '+line;
  const meta=document.createElement('small');meta.textContent='Окончание: '+report.endings[i].word+' · примерно '+report.syllables[i]+' слогов'+(report.endings[i].stressKnown?' · ударение известно':' · ударение не проверено');
  row.append(text,meta);list.appendChild(row);
 });result.appendChild(list);
 const scores=document.createElement('p');scores.className='muted smallprint';scores.textContent='Сходство окончаний: '+report.scores.map(x=>x.name+' '+Math.round(x.score)).join(' · ');result.appendChild(scores);
 const rhythm=document.createElement('p');rhythm.className='muted smallprint';const spread=Math.max(...report.syllables)-Math.min(...report.syllables);rhythm.textContent='Ритм: '+report.syllables.join(' / ')+' слогов. '+(spread<=2?'Длина строк близкая.':spread<=4?'Есть заметные различия в длине строк.':'Строки сильно различаются по длине — проверь их под бит.');result.appendChild(rhythm);
 const inner=document.createElement('p');inner.className='muted smallprint';const count=report.internal.reduce((n,x)=>n+x.length,0);inner.textContent='Внутренние созвучия: '+count+(count?'. Возможные пары: '+report.internal.flat().slice(0,8).map(x=>x.join(' ↔ ')).join(', '):'. Явных совпадений не найдено.');result.appendChild(inner);
 const caveat=document.createElement('p');caveat.className='muted smallprint';caveat.textContent='Это ориентировочная автоматическая оценка по написанию и локальным подсказкам произношения. Читай вслух: естественность рифмы и музыкальный ритм алгоритм не может гарантировать.';result.appendChild(caveat);
};

$('#findRhymesBtn').onclick=()=>{const word=$('#rhymeWord').value.trim();if(!word){toast('Введи слово');return}renderRhymeChoices(findRhymeGroups(word))};
$('#rhymeWord').addEventListener('keydown',e=>{if(e.key==='Enter')$('#findRhymesBtn').click()});
$('#rhymeLanguage').addEventListener('change',()=>{if($('#rhymeWord').value.trim())$('#findRhymesBtn').click()});
$('#addSelectedRhymes').onclick=()=>{if(!selectedRhymes.length)return;const area=$('#rhymeNotes');area.value+=(area.value?'\n':'')+selectedRhymes.join('\n');selectedRhymes=[];$('#rhymeSuggestions').querySelectorAll('.rhyme-chip.selected').forEach(b=>{b.classList.remove('selected');b.setAttribute('aria-pressed','false')});$('#addSelectedRhymes').disabled=true;toast('Выбранные рифмы добавлены')};
let mediaRecorder=null,recordChunks=[];
$('#recordStart').onclick=async()=>{
 try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});recordChunks=[];mediaRecorder=new MediaRecorder(stream);
 mediaRecorder.ondataavailable=e=>{if(e.data.size)recordChunks.push(e.data)};
 mediaRecorder.onstop=async()=>{const blob=new Blob(recordChunks,{type:mediaRecorder.mimeType||'audio/webm'});stream.getTracks().forEach(t=>t.stop());if(blob.size>25*1024*1024){toast('Запись больше 25 МБ и не сохранена');return}const name=prompt('Название записи','Новый набросок')||'Новый набросок';await put('recordings',{id:uid(),name,blob,type:blob.type,createdAt:Date.now(),songId:currentSongId||null});renderRecordings();$('#recordState').textContent='СОХРАНЕНО';};
 mediaRecorder.start();$('#recordStart').disabled=true;$('#recordStop').disabled=false;$('#recordState').textContent='ИДЁТ ЗАПИСЬ';
 }catch(e){toast('Не удалось включить микрофон. Проверь разрешение Safari.')}
};
$('#recordStop').onclick=()=>{if(mediaRecorder&&mediaRecorder.state==='recording'){mediaRecorder.stop();$('#recordStart').disabled=false;$('#recordStop').disabled=true}};
async function renderRecordings(){const root=$('#recordingsList');if(!root)return;root.innerHTML='';const items=(await all('recordings')).sort((a,b)=>b.createdAt-a.createdAt);if(!items.length){root.textContent='Записей пока нет.';return}items.forEach(item=>{const el=document.createElement('div');el.className='media-item';const title=document.createElement('b');title.textContent=item.name;const audio=document.createElement('audio');audio.controls=true;audio.src=URL.createObjectURL(item.blob);const remove=document.createElement('button');remove.className='text-btn';remove.textContent='Удалить';remove.onclick=async()=>{await del('recordings',item.id);renderRecordings()};el.append(title,audio,remove);root.append(el)})}
$('#beatUpload').onchange=async e=>{for(const file of [...e.target.files]){if(file.size>35*1024*1024){toast(file.name+' больше 35 МБ — пропущен');continue}await put('beats',{id:uid(),name:file.name,blob:file,type:file.type,size:file.size,createdAt:Date.now()})}e.target.value='';renderBeats();toast('Биты добавлены')};
async function renderBeats(){const root=$('#beatsList');if(!root)return;root.innerHTML='';const items=(await all('beats')).sort((a,b)=>b.createdAt-a.createdAt);if(!items.length){root.textContent='Добавь свои минуса в аудиоформате.';return}items.forEach(item=>{const el=document.createElement('div');el.className='media-item';const title=document.createElement('b');title.textContent=item.name;const audio=document.createElement('audio');audio.controls=true;audio.src=URL.createObjectURL(item.blob);const meta=document.createElement('small');meta.textContent=(item.size/1048576).toFixed(1)+' МБ';const remove=document.createElement('button');remove.className='text-btn';remove.textContent='Удалить';remove.onclick=async()=>{await del('beats',item.id);renderBeats()};el.append(title,meta,audio,remove);root.append(el)})}
async function renderArchive(){const root=$('#archiveList');root.innerHTML='';const songs=(await all('songs')).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));songs.forEach(s=>{const el=document.createElement('div');el.className='media-item';const title=document.createElement('b');title.textContent=s.title||'Без названия';const status=document.createElement('small');status.textContent=s.status||'Идея';const open=document.createElement('button');open.className='text-btn';open.textContent='Открыть';open.onclick=()=>openSong(s.id);el.append(title,status,open);root.append(el)});if(!songs.length)root.textContent='Архив пока пуст.';const versions=await all('versions');if(versions.length){const heading=document.createElement('h3');heading.textContent='Сохранённые версии';root.append(heading);versions.sort((a,b)=>b.createdAt-a.createdAt).forEach(v=>{const el=document.createElement('div');el.className='media-item';const title=document.createElement('b');title.textContent=v.title+' · версия';const date=document.createElement('small');date.textContent=new Date(v.createdAt).toLocaleString('ru-RU');el.append(title,date);root.append(el)})}}
async function renderStats(){const songs=await all('songs'),ideas=await all('ideas'),rhymes=await all('rhymes'),beats=await all('beats'),recs=await all('recordings');const words=songs.reduce((n,s)=>n+(s.sections||[]).reduce((m,x)=>m+(x.text.trim()?x.text.trim().split(/\s+/).length:0),0),0);$('#statsDetail').innerHTML=`<div class="stats-grid">${[['Песни',songs.length],['Готовые',songs.filter(s=>s.status==='Готова').length],['Слова',words],['Идеи',ideas.length],['Подборки рифм',rhymes.length],['Биты',beats.length],['Записи',recs.length]].map(x=>`<div class="stat-card"><b>${x[1]}</b><small>${x[0]}</small></div>`).join('')}</div>`}
$('#duplicateVersionBtn').onclick=async()=>{if(!currentSongId)return;await saveCurrent();const song=getSong();await put('versions',{id:uid(),songId:currentSongId,title:song.title,sections:song.sections,createdAt:Date.now()});toast('Снимок версии сохранён в архиве')};
$('#archiveSongBtn').onclick=async()=>{if(!currentSongId)return;$('#songStatus').value='Готова';await saveCurrent();toast('Песня отмечена как готовая')};

(async()=>{try{db=await openDB();await renderRecent();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});}catch(e){toast('Не удалось открыть локальную базу данных')}})();
