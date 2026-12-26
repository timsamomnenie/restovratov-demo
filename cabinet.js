/* Isolated demo. No server API or durable browser storage; no credentials or real messages. */
(() => {
  'use strict'
  const $ = sel => document.querySelector(sel), view = $('#view'), login = $('#login'), dashboard = $('#dashboard')
  const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch])
  const fmt = new Intl.DateTimeFormat('ru-RU',{dateStyle:'medium',timeStyle:'short'})
  const date = value => fmt.format(new Date(value))
  const money = n => new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(n)
  const statuses = ['Заявка создана','Ожидает фотографий','На проверке','Требуется уточнение','Оценка подготовлена','Работа согласована','Работа выполняется','Завершено']
  const types = ['Окно','Дверь','Лестница','Интерьер','Экстерьер']
  const materials = ['Массив','Шпон','МДФ','ПВХ','Алюминий','Другое']
  const damages = ['Изношено покрытие','Скол или царапина','Много дефектов поверхности','Перекосы и трещины','Нужен осмотр']
  const services = ['Реставрация и покраска','Локальный ремонт','Регулировка и обслуживание','Подбор покрытия','Нужна консультация']
  const contacts = ['Телефон','Email']
  let requests = [], profile = null, active = false, generation = 0, lastActive = 0, currentView = 'home', currentId = null, photoList = [], photoIndex = 0
  const blobUrls = new Set()
  const idleLimit = 30 * 60 * 1000
  const photoBytes = () => requests.reduce((n,r) => n + r.photos.reduce((a,p)=>a+(p.bytes||0),0) + r.messages.reduce((a,m)=>a+m.photos.reduce((b,p)=>b+(p.bytes||0),0),0), 0)
  const now = () => new Date().toISOString()
  const reference = () => 'DEMO-' + crypto.randomUUID().slice(0,8).toUpperCase()
  const statusTag = s => '<span class="status '+(s===7?'done':s===1||s===3?'wait':s>=5?'work':'')+'">'+escape(statuses[s]||statuses[0])+'</span>'
  const button = (label, action, cls='secondary', id='') => '<button type="button" class="'+cls+'" data-action="'+action+'"'+(id?' data-id="'+escape(id)+'"':'')+'>'+escape(label)+'</button>'
  const heading = (title, sub='', action='') => '<div class="page-head"><div><h1 tabindex="-1">'+escape(title)+'</h1>'+(sub?'<p>'+escape(sub)+'</p>':'')+'</div>'+action+'</div>'
  const select = (name, label, values, val='') => '<label class="field">'+escape(label)+'<select name="'+name+'" required>'+values.map(x=>'<option'+(x===val?' selected':'')+'>'+escape(x)+'</option>').join('')+'</select></label>'
  const input = (name,label,value='',attrs='') => '<label class="field">'+escape(label)+'<input name="'+name+'" value="'+escape(value)+'" '+attrs+'></label>'
  const files = (label='Фотографии изделия') => '<label class="field full">'+label+'<input name="files" type="file" accept="image/jpeg,image/png,image/webp" multiple><span class="tip">JPG, PNG, WebP · до 4 МБ на файл · не более 5 фотографий. Только тестовые изображения.</span><span class="file-readout" role="status"></span></label>'
  const formError = '<p class="error full" role="alert"></p>'
  const photo = (url,name,bytes=0) => ({url,name,bytes})
  const sample = () => {
    const t = Date.now(), old = h => new Date(t-h*3600000).toISOString()
    return [
      {id:reference(),created:old(52),updated:old(8),type:'Окно',material:'Массив',condition:'Изношено покрытие',width:100,height:200,quantity:1,city:'Тестовый город',service:'Реставрация и покраска',description:'Демонстрационный пример: обновление деревянной рамы.',contact:'Телефон',price:'От '+money(16000),status:4,photos:[photo('/restovratov-demo/w13.webp','Иллюстрация из материалов сайта'),photo('/restovratov-demo/w30.webp','Иллюстрация процесса')],history:[{time:old(52),text:'Демонстрационная заявка создана.'},{time:old(50),text:'Добавлены демонстрационные изображения.'},{time:old(8),text:'Пример статуса «Оценка подготовлена».'}],messages:[{time:old(12),text:'Тестовый вопрос: можно ли подобрать оттенок?',photos:[]}],sample:true},
      {id:reference(),created:old(26),updated:old(26),type:'Дверь',material:'Массив',condition:'Скол или царапина',width:90,height:210,quantity:1,city:'Тестовый город',service:'Локальный ремонт',description:'Демонстрационный пример: восстановление поверхности двери.',contact:'Email',price:'После диагностики',status:1,photos:[],history:[{time:old(26),text:'Демонстрационная заявка создана. Пример статуса «Ожидает фотографий».'}],messages:[],sample:true}
    ]
  }
  function lookup(id){ return active ? requests.find(r=>r.id===id) : undefined }
  function show(name,id=null,message=''){
    if(!active)return
    if(Date.now()-lastActive>=idleLimit){end('Демо-сеанс завершён из-за бездействия.');return}
    currentView=name;currentId=id
    document.querySelectorAll('#cabNav button').forEach(b=>b.dataset.view===name || (name==='detail'&&b.dataset.view==='requests')?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))
    let html
    if(name==='home')html=home()
    else if(name==='requests')html=list()
    else if(name==='new')html=newForm()
    else if(name==='profile')html=profileForm()
    else if(name==='contact')html=contact()
    else if(name==='detail'){const r=lookup(id);html=r?detail(r):heading('Заявка не найдена','Заявки доступны только в текущем демо-сеансе.')+button('К моим заявкам','requests')}
    else html=home()
    view.innerHTML=(message?'<p class="success" role="status">'+escape(message)+'</p>':'')+'<div class="enter">'+html+'</div>'
    $('#announce').textContent=message||view.querySelector('h1')?.textContent||''
    view.querySelector('h1')?.focus({preventScroll:true})
    if(window.innerWidth<=768) $('.demo-banner').scrollIntoView({block:'start'})
    else window.scrollTo({top:0,behavior:'instant'})
  }
  function card(r){
    const pic=r.photos[0]?'<img src="'+escape(r.photos[0].url)+'" alt="Фото тестовой заявки" width="100" height="100" loading="lazy">':'<div class="placeholder" aria-hidden="true">Р</div>'
    return '<article class="request-card">'+pic+'<div class="request-info"><span class="request-id">'+escape(r.id)+' · демо</span><h3>'+escape(r.type+' · '+r.service)+'</h3><p>'+escape(r.description)+'</p><p>Создана '+date(r.created)+'</p><p>Обновлена '+date(r.updated)+'</p></div><div class="request-meta">'+statusTag(r.status)+button('Открыть заявку','detail','secondary',r.id)+'</div></article>'
  }
  const empty = () => '<div class="empty"><h2>У вас пока нет заявок</h2><p>Создайте тестовое обращение и посмотрите, как будет работать кабинет.</p>'+button('Новая заявка','new','primary')+'</div>'
  function home(){
    const sorted=[...requests].sort((a,b)=>b.updated.localeCompare(a.updated))
    return heading('Добро пожаловать, '+profile.name,'Обзор ваших демонстрационных обращений.',button('Новая заявка','new','primary'))+
    '<div class="stats"><div class="stat"><strong>'+requests.length+'</strong><span>Всего заявок</span></div><div class="stat"><strong>'+requests.filter(r=>r.status!==7).length+'</strong><span>Активных обращений</span></div><div class="stat"><strong>'+requests.filter(r=>r.status===7).length+'</strong><span>Завершено</span></div></div>'+
    '<div class="section-head"><h2>Последние обновления</h2>'+button('Все заявки','requests','quiet')+'</div>'+(sorted.length?'<div class="request-list">'+sorted.slice(0,3).map(card).join('')+'</div>':empty())+
    '<div class="hero-cab"><div class="intro"><span class="eyebrow">Ваши работы</span><h2>От первого фото до готового изделия</h2><p class="muted">Следите за этапами реставрации и сохраняйте параметры в одном месте.</p><div class="actions">'+button('Мои заявки','requests')+button('Профиль','profile')+button('Связаться с мастерской','contact')+'</div></div><img src="/restovratov-demo/o3.webp" alt="Реставрация деревянных окон" width="1024" height="768"></div>'
  }
  function list(){
    return heading('Мои заявки','Демонстрационные данные текущего сеанса.',button('Новая заявка','new','primary'))+
      (requests.length?'<div class="request-list">'+[...requests].reverse().map(card).join('')+'</div>':empty())+
      '<div class="panel stack list-spacer"><h2>Статусы обращения</h2><p class="muted">Этапы, предусмотренные интерфейсом. Реальные статусы появятся после подключения мастерской.</p><div class="status-guide">'+statuses.map((_,i)=>statusTag(i)).join('')+'</div></div>'
  }
  const thumbs = (photos, scope) => photos.length ? '<div class="photo-grid">'+photos.map((p,i)=>'<button type="button" class="photo-tile" data-action="photo" data-scope="'+escape(scope)+'" data-index="'+i+'" aria-label="Открыть фото '+(i+1)+'"><img loading="lazy" src="'+escape(p.url)+'" alt="'+escape(p.name)+'" width="240" height="180"><span>'+escape(p.name)+'</span></button>').join('')+'</div>' : '<p class="muted">Фотографии пока не добавлены.</p>'
  const fact = (k,v) => '<dt>'+escape(k)+'</dt><dd>'+escape(v)+'</dd>'
  function detail(r){
    const timeline = '<ol class="timeline">'+r.history.map(e=>'<li><time datetime="'+escape(e.time)+'">'+date(e.time)+'</time><p>'+escape(e.text)+'</p></li>').join('')+'</ol>'
    return heading('Заявка '+r.id,'Демонстрационные данные · обновлена '+date(r.updated),button('К моим заявкам','requests'))+
      '<div class="detail-layout"><div class="stack"><div class="panel stack"><div class="section-head"><h2>Детали заявки</h2>'+statusTag(r.status)+'</div><dl class="facts">'+fact('Создана',date(r.created))+fact('Изделие',r.type)+fact('Материал',r.material)+fact('Состояние',r.condition)+fact('Размеры',r.width+' × '+r.height+' см')+fact('Количество',r.quantity)+fact('Город',r.city)+fact('Услуга',r.service)+fact('Связь',r.contact)+'</dl><p class="summary-text">'+escape(r.description)+'</p><div class="price-box"><span class="eyebrow">Ориентировочная стоимость</span><strong>'+escape(r.price)+'</strong><p class="small">Точная стоимость определяется после диагностики. Верхняя граница не подтверждена.</p></div></div>'+
      '<div class="panel stack"><h2>Фотографии</h2><p class="small">Иллюстрации и тестовые фото. Они не передаются мастерской.</p>'+thumbs(r.photos,'request')+'<form id="addPhoto" class="form-grid" novalidate>'+files('Добавить фотографию')+formError+'<div class="actions full"><button class="primary" type="submit">Добавить фото</button></div></form></div>'+
      '<div class="panel stack" id="questions"><h2>Вопросы и консультация</h2><p class="notice">Демо-переписка. Сообщения остаются в этой вкладке, ответов мастерской нет.</p>'+
      (r.messages.length?r.messages.map((m,i)=>'<article class="message"><span class="eyebrow">Тестовый вопрос · '+date(m.time)+'</span><p>'+escape(m.text)+'</p>'+ (m.photos.length?thumbs(m.photos,'msg-'+i):'')+'</article>').join(''):'<p class="muted">Вопросов пока нет.</p>')+
      '<form id="questionForm" class="form-grid" novalidate><label class="field full">Ваш вопрос<textarea name="question" required maxlength="1000" placeholder="Например, можно ли подобрать цвет?"></textarea></label>'+files('Приложить фото (необязательно)')+formError+'<div class="actions full"><button type="submit" class="primary">Сохранить тестовый вопрос</button></div></form></div></div>'+
      '<div class="stack"><div class="panel stack"><h2>История заявки</h2><p class="small">Только фактические события демо-сеанса'+(r.sample?' и явно заданный тестовый пример.':'.')+'</p>'+timeline+'</div><div class="panel stack"><h2>Следующий шаг</h2><p>'+escape(r.status===1?'Добавьте фотографию изделия.':r.status===4?'Оценка в примере условная; можно уточнить детали.':'Прикрепите фото и задайте вопрос мастеру в тестовом режиме.')+'</p><div class="actions">'+button('Задать вопрос','question')+button('Получить консультацию','consult')+'</div></div></div></div>'
  }
  function newForm(){
    return heading('Новая заявка','Создайте тестовое обращение. Реальная заявка не будет отправлена.')+
      '<div class="panel"><form id="newForm" class="form-grid" novalidate><p class="form-heading">Что нужно восстановить</p>'+
      select('type','Изделие',types)+select('material','Материал',materials)+select('condition','Состояние изделия',damages)+select('service','Услуга',services)+
      '<p class="form-heading">Размеры и город</p>'+input('width','Ширина, см','100','type="number" min="1" max="10000" required inputmode="numeric"')+input('height','Высота или длина, см','200','type="number" min="1" max="10000" required inputmode="numeric"')+
      input('quantity','Количество','1','type="number" min="1" max="10000" required inputmode="numeric"')+input('city','Город','Тестовый город','required maxlength="80" autocomplete="off"')+
      '<label class="field full">Описание задачи<textarea name="description" rows="4" required maxlength="1000" placeholder="Опишите тестовую задачу"></textarea></label>'+files()+select('contact','Удобный способ связи',contacts)+
      '<div class="notice full">Только тестовая заявка. Ориентир рассчитывается по начальным ставкам из прайса; окончательную цену определяют после диагностики. Данные не покидают вкладку.</div>'+formError+
      '<div class="actions full"><button class="primary" type="submit">Создать тестовую заявку</button>'+button('Отмена','requests')+'</div></form></div>'
  }
  function profileForm(){
    return heading('Профиль','Настройки демонстрационного клиента. Настоящие контакты не вводите.')+
      '<div class="panel"><form id="profileForm" class="form-grid" novalidate>'+input('name','Имя',profile.name,'required maxlength="60" autocomplete="off"')+
      input('phone','Тестовый телефон',profile.phone,'type="tel" inputmode="tel" autocomplete="off" placeholder="+70000000000" maxlength="24"')+
      input('email','Тестовый email',profile.email,'type="email" autocomplete="off" placeholder="demo@example.test" maxlength="100"')+
      input('city','Город',profile.city,'maxlength="80" autocomplete="off"')+select('contact','Предпочтительный способ связи',contacts,profile.contact)+
      '<p class="form-heading">Уведомления</p><label class="check full"><input type="checkbox" name="updates" '+(profile.updates?'checked':'')+'> Обновления по заявкам (демо)</label><label class="check full"><input type="checkbox" name="messages" '+(profile.messages?'checked':'')+'> Новые сообщения (демо)</label>'+
      '<p class="tip full">Телефон допускается только +70000000000, почта — адрес в домене .test или .invalid. Уведомления не отправляются.</p>'+formError+'<div class="actions full"><button type="submit" class="primary">Сохранить изменения</button>'+button('Выйти из кабинета','logout')+'</div></form></div>'
  }
  function contact(){
    return heading('Связаться с мастерской','Переписка и заявки в кабинете пока работают только в демонстрационном режиме.')+
      '<div class="panel stack"><h2>Контакты</h2><p>Настоящие контакты компании доступны на основном сайте. Демо-вопрос не передаётся мастеру.</p><a href="/restovratov-demo/#contacts">Контакты на сайте RESTOVRATOV</a><p class="muted">Чтобы протестировать вопрос по работе, откройте одну из заявок.</p><div class="actions">'+button('Мои заявки','requests','primary')+button('Новая заявка','new')+'</div></div>'
  }
  function event(r,text){const time=now();r.updated=time;r.history.push({time,text})}
  function start(withSample=true){
    if(active)return
    generation++;active=true;lastActive=Date.now();requests=withSample?sample():[]
    profile={name:'Демо-клиент',phone:'',email:'',city:'Тестовый город',contact:'Телефон',updates:true,messages:false}
    $('#sideName').textContent=profile.name;login.hidden=true;dashboard.hidden=false;$('#logout').hidden=false
    show('home')
  }
  function end(message='Вы вышли из демо. Тестовые данные удалены.'){
    generation++;active=false;requests=[];profile=null;photoList=[];currentId=null;currentView='home'
    if($('#photoDialog').open)$('#photoDialog').close()
    $('#photoBig').removeAttribute('src');blobUrls.forEach(u=>URL.revokeObjectURL(u));blobUrls.clear()
    view.replaceChildren();$('#sideName').textContent='Демо-клиент';dashboard.hidden=true;login.hidden=false;$('#logout').hidden=true
    $('#loginStatus').textContent=message;$('#enterDemo').focus();window.scrollTo(0,0)
  }
  $('#enterDemo').addEventListener('click',()=>start(true))
  const emptyEntry=document.createElement('button');emptyEntry.type='button';emptyEntry.className='secondary';emptyEntry.id='emptyDemo';emptyEntry.textContent='Начать без примеров';$('#enterDemo').after(emptyEntry);emptyEntry.addEventListener('click',()=>start(false))
  $('#logout').addEventListener('click',()=>end())
  for(const name of ['pointerdown','keydown','input'])document.addEventListener(name,()=>{if(active){if(Date.now()-lastActive>=idleLimit)end('Демо-сеанс завершён из-за бездействия.');else lastActive=Date.now()}},{passive:true})
  setInterval(()=>{if(active&&Date.now()-lastActive>=idleLimit)end('Демо-сеанс завершён из-за бездействия.')},15000)
  document.addEventListener('visibilitychange',()=>{if(active&&Date.now()-lastActive>=idleLimit)end('Демо-сеанс завершён из-за бездействия.')})
  window.addEventListener('pagehide',()=>{if(active)end('Демо-сеанс завершён.')})
  $('#cabNav').addEventListener('click',e=>{const b=e.target.closest('button[data-view]');if(b)show(b.dataset.view)})
  view.addEventListener('click',e=>{
    const b=e.target.closest('button[data-action]');if(!b||!active)return
    const action=b.dataset.action
    if(action==='logout'){end();return}
    if(action==='detail'){show('detail',b.dataset.id);return}
    if(action==='question'||action==='consult'){const text=$('#questionForm textarea');if(text){if(action==='consult'&&!text.value)text.value='Тестовый запрос на консультацию.';text.focus();text.scrollIntoView({block:'center'})}return}
    if(action==='photo'){const r=lookup(currentId);if(!r)return;const scope=b.dataset.scope;const arr=scope==='request'?r.photos:r.messages[Number(scope.slice(4))]?.photos;if(arr?.length)openPhoto(arr,Number(b.dataset.index));return}
    if(['home','requests','new','profile','contact'].includes(action))show(action)
  })
  document.addEventListener('change',e=>{if(e.target.type==='file'&&e.target.closest('#view')){const el=e.target.closest('label').querySelector('.file-readout');el.textContent=[...e.target.files].map(f=>f.name).join(', ')||'Файлы не выбраны'}})
  const modal=$('#photoDialog'), photoBig=$('#photoBig')
  function openPhoto(list,index){photoList=list;photoIndex=Math.min(list.length-1,Math.max(0,index));renderPhoto();modal.showModal();$('#photoClose').focus()}
  function renderPhoto(){const p=photoList[photoIndex];if(!p)return;photoBig.src=p.url;photoBig.alt=p.name;$('#photoTitle').textContent=p.name;$('#photoCount').textContent=(photoIndex+1)+' / '+photoList.length;$('#photoPrev').disabled=photoList.length<2;$('#photoNext').disabled=photoList.length<2;$('.photo-stage').classList.remove('zoomed');$('#photoZoom').setAttribute('aria-pressed','false');$('#photoZoom').textContent='Увеличить'}
  function move(n){photoIndex=(photoIndex+n+photoList.length)%photoList.length;renderPhoto()}
  $('#photoClose').addEventListener('click',()=>modal.close());$('#photoPrev').addEventListener('click',()=>move(-1));$('#photoNext').addEventListener('click',()=>move(1))
  $('#photoZoom').addEventListener('click',()=>{const z=$('.photo-stage').classList.toggle('zoomed');$('#photoZoom').setAttribute('aria-pressed',String(z));$('#photoZoom').textContent=z?'Уменьшить':'Увеличить'})
  modal.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}})
  modal.addEventListener('close',()=>{photoBig.removeAttribute('src');photoList=[]})
  function error(form,text,field){form.querySelector('.error').textContent=text;if(field){field.setAttribute('aria-invalid','true');field.focus()}}
  view.addEventListener('input',e=>{e.target.removeAttribute('aria-invalid');const err=e.target.closest('form')?.querySelector('.error');if(err)err.textContent=''})
  function validate(form){
    for(const field of form.elements){if(field.required&&typeof field.value==='string'&&!field.value.trim()){error(form,'Заполните обязательные поля.',field);return false}if(field.validity&&!field.validity.valid){error(form,field.type==='number'?'Введите целое число от 1 до 10 000.':'Проверьте заполнение поля.',field);return false}}
    return true
  }
  function fileType(bytes,type){
    return type==='image/jpeg'&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255 || type==='image/png'&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v) || type==='image/webp'&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP'
  }
  async function checkPhotos(list,existing=0){
    const items=[...list];if(items.length+existing>5)throw Error('Разрешено не больше 5 фотографий.')
    if(photoBytes()+items.reduce((a,f)=>a+f.size,0)>12*1024*1024)throw Error('Достигнут общий лимит демо-сеанса: 12 МБ.')
    const result=[]
    try {
      for(const f of items){
        if(!f.size||f.size>4*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type)||!fileType(new Uint8Array(await f.slice(0,12).arrayBuffer()),f.type))throw Error('Выберите корректное JPG, PNG или WebP до 4 МБ.')
        const url=URL.createObjectURL(f);result.push(photo(url,f.name.slice(0,100),f.size))
        const image=new Image();image.src=url;await image.decode().catch(()=>{throw Error('Не удалось открыть изображение.')})
        if(image.naturalWidth*image.naturalHeight>24e6)throw Error('Изображение слишком большое. Максимум 24 мегапикселя.')
      }
      return result
    }catch(e){result.forEach(p=>URL.revokeObjectURL(p.url));throw e}
  }
  function estimate(type,material,service,width,height,quantity){
    const rates=[[8000,0,0,4500,4500],[8000,0,0,5000],[5000]]
    const rate=service==='Реставрация и покраска'?rates[types.indexOf(type)]?.[materials.indexOf(material)]:0
    return rate?'От '+money(Math.ceil(rate*width*height*quantity/10000)):'После диагностики'
  }
  view.addEventListener('submit',async e=>{
    e.preventDefault()
    const form=e.target;if(!active||!validate(form))return
    const data=new FormData(form), get=k=>String(data.get(k)||'').trim(), btn=form.querySelector('button[type=submit]')
    if(!btn||btn.disabled)return
    if(form.id==='profileForm'){
      if(get('phone')&&get('phone').replace(/\D/g,'')!=='70000000000'){error(form,'Используйте только тестовый номер +70000000000.',form.elements.phone);return}
      if(get('email')&&!/^[^@\s]+@[^@\s]+\.(test|invalid)$/i.test(get('email'))){error(form,'Используйте тестовый адрес с окончанием .test или .invalid.',form.elements.email);return}
      profile={name:get('name'),phone:get('phone'),email:get('email'),city:get('city'),contact:contacts.includes(get('contact'))?get('contact'):'Телефон',updates:data.has('updates'),messages:data.has('messages')}
      $('#sideName').textContent=profile.name;show('profile',null,'Тестовые настройки сохранены в этой вкладке.');return
    }
    const r=lookup(currentId), gen=generation, id=form.id, upload=form.elements.files
    if(id!=='newForm'&&!r){error(form,'Заявка не найдена.');return}
    if(id==='newForm'&&requests.length>=20){error(form,'Лимит демо-сеанса — 20 заявок.');return}
    if(id==='questionForm'&&r.messages.length>=20){error(form,'Лимит демо-заявки — 20 вопросов.');return}
    if(id==='addPhoto'&&!upload.files.length){error(form,'Выберите хотя бы одну фотографию.',upload);return}
    const label=btn.textContent;btn.disabled=true;btn.setAttribute('aria-busy','true');btn.textContent='Проверяем…';form.setAttribute('aria-busy','true')
    let pics=[]
    try {
      pics=await checkPhotos(upload?.files||[],id==='addPhoto'?r.photos.length:0)
      if(!active||gen!==generation||!form.isConnected){pics.forEach(p=>URL.revokeObjectURL(p.url));return}
      pics.forEach(p=>blobUrls.add(p.url))
      if(id==='newForm'){
        if(!types.includes(get('type'))||!materials.includes(get('material'))||!damages.includes(get('condition'))||!services.includes(get('service'))||!contacts.includes(get('contact')))throw Error('Выберите параметры из списка.')
        const t=now(), a={id:reference(),created:t,updated:t,type:get('type'),material:get('material'),condition:get('condition'),service:get('service'),width:Number(get('width')),height:Number(get('height')),quantity:Number(get('quantity')),city:get('city'),description:get('description'),contact:get('contact'),status:pics.length?0:1,photos:pics,history:[{time:t,text:'Тестовая заявка создана.'}],messages:[],sample:false}
        a.price=estimate(a.type,a.material,a.service,a.width,a.height,a.quantity);if(pics.length)a.history.push({time:t,text:'Добавлены тестовые фотографии.'});requests.push(a);show('detail',a.id,'Тестовая заявка создана. Номер: '+a.id+'. В мастерскую ничего не отправлено.')
      }else if(id==='addPhoto'){r.photos.push(...pics);const changed=r.status===1;if(changed)r.status=0;event(r,'Добавлено тестовых фотографий: '+pics.length+'.');if(changed)event(r,'Демо-статус изменён: «Заявка создана».');show('detail',r.id,'Фотографии добавлены в демо.')}
      else if(id==='questionForm'){r.messages.push({time:now(),text:get('question'),photos:pics});event(r,'Сохранён тестовый вопрос'+(pics.length?' с фото':'')+'.');show('detail',r.id,'Тестовый вопрос сохранён. Мастерская его не получила.')}
    }catch(err){pics.forEach(p=>{URL.revokeObjectURL(p.url);blobUrls.delete(p.url)});if(form.isConnected)error(form,err.message||'Не удалось обработать данные.')}
    finally{if(form.isConnected){btn.disabled=false;btn.textContent=label;btn.removeAttribute('aria-busy');form.removeAttribute('aria-busy')}}
  })
})()
