const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)],
  by = (id) => document.getElementById(id),
  put = (id, html) => (by(id).innerHTML = html),
  click = (id, fn) => (by(id).onclick = fn)
const dialog = $('dialog'),
  header = by('siteHeader'),
  nav = by('nav'),
  compactNav = matchMedia('(max-width:1300px)'),
  show = (html) => {
    put('inside', html)
    $('#inside h3').id = 'modalHeading'
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    by('close').focus({ preventScroll: true })
    animate(by('inside'), riseFrames, 240)
  }
click('close', () => dialog.close())
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const b = dialog.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close()
  }
})
function toggleNav(open, focus = false) {
  nav.classList.toggle('open', open)
  by('menu').setAttribute('aria-expanded', String(open))
  nav.inert = compactNav.matches && !open
  if (focus) (open ? $('nav a') : by('menu')).focus({ preventScroll: true })
}
toggleNav(false)
compactNav.addEventListener('change', () => toggleNav(false))
nav.addEventListener('click', (e) => {
  if (e.target.closest('a') && compactNav.matches) {
    const hash = e.target.closest('a').hash
    const target = hash ? document.querySelector(hash) : null
    toggleNav(false)
    if (target) {
      target.tabIndex = -1
      target.focus({preventScroll:true})
    }
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) toggleNav(false, true)
})
document.addEventListener('click', (e) => {
  if (!e.target.closest('header') && nav.classList.contains('open')) toggleNav(false)
})
by('menu').onclick = () => toggleNav(!nav.classList.contains('open'), true)
header.addEventListener('focusout', (e) => {
  if (e.relatedTarget && !header.contains(e.relatedTarget)) toggleNav(false)
})
const reduce = matchMedia('(prefers-reduced-motion: reduce)'),
  mobile = matchMedia('(max-width:760px)')
const imageSrc = (k) => '/restovratov-demo/' + k + '.webp'
// Резервные миниатюры запрашиваются только при сбое загрузки оригинала.
let fallbackRequest
async function fallback(key) {
  fallbackRequest ??= import('/restovratov-demo/previews.js').then(() => window.restPhotos).catch(() => ({}))
  return (await fallbackRequest)?.[key]
}
async function recover(el) {
  if (el.tagName !== 'IMG') return
  const path = el.getAttribute('src')
  const key = path?.split('/').pop()?.match(/^([a-z0-9]+)\.webp$/)?.[1]
  if (key) {
    const replacement = await fallback(key)
    if (!el.isConnected || path !== el.getAttribute('src')) return
    if (replacement) {
      el.removeAttribute('srcset')
      el.src = replacement
      return
    }
  }
  el.hidden = true
  const holder =
    el.closest('.projectPhoto,.servicePhoto,#scene,.slider,.orgCover,#sample,#projectPic,.letterCard') || el
  holder.classList.add('missing')
  if (holder.matches('.slider,#sample,#scene,#projectPic'))
    holder.setAttribute('aria-label', 'Фото временно недоступно')
  if (holder.matches('.projectPhoto,.servicePhoto,.letterCard'))
    holder.closest('article')?.classList.add('noPhoto')
}
document.addEventListener('error', (e) => recover(e.target), true)
all('img').forEach((el) => {
  if (el.complete && !el.naturalWidth) recover(el)
})
const sizes = {"g203":[768,1024],"w23":[1000,667],"w27":[1024,684],"w13":[1023,984],"g14":[768,1024],"g113":[768,1024],"g41":[768,1024],"o6":[1024,684],"g217":[768,1024],"w19":[1024,779],"g91":[768,1024],"w21":[1000,667],"g205":[768,1024],"g210":[768,1024],"o3":[1024,768],"w29":[412,275],"o5":[1024,983],"g90":[768,1024],"g349":[768,1024],"g9":[768,1024],"s11":[1024,595],"g12":[768,1024],"w20":[1024,768],"g47":[768,1024],"g112":[768,1024],"g224":[768,1024],"g206":[768,1024],"w30":[980,600],"w25":[1024,686],"hotel":[1187,793],"g46":[768,1024],"g338":[768,1024],"g350":[768,1024],"w38":[1024,681],"o12":[557,788],"w17":[1024,707],"atelier":[1920,1439],"w16":[1024,767],"g337":[768,1024]}
const imageSize = (key) => sizes[key] || [768, 1024]
const img = (key, alt, quick = false) =>
  `<img width="${imageSize(key)[0]}" height="${imageSize(key)[1]}" ` +
  (quick ? 'fetchpriority="low"' : 'loading="lazy"') +
  ' decoding="async" src="' +
  imageSrc(key) +
  '" alt="' +
  alt +
  '">'
function animate(el, frames, duration = 440, delay = 0) {
  if (reduce.matches || !el?.animate) return
  el.getAnimations()
    .filter((a) => a.id === 'atelier')
    .forEach((a) => a.cancel())
  return el.animate(frames, {
    id: 'atelier',
    duration,
    delay,
    fill: 'backwards',
    easing: 'cubic-bezier(.16,.85,.3,1)',
  })
}
const peel = [
  { transform: 'translateY(7px)', opacity: 0.45 },
  { transform: 'none', opacity: 1 },
]
const riseFrames = [
  { transform: 'translateY(8px)', opacity: 0.8 },
  { transform: 'none', opacity: 1 },
]
const watch = new IntersectionObserver(
  (entries) => {
    const groups = new Map()
    for (const { target: node, isIntersecting } of entries) {
      if (!isIntersecting) continue
      watch.unobserve(node)
      if (reduce.matches) continue
      const group = node.closest('#cards,#serviceList,.orgList,.columns,.trust')
      const position = groups.get(group) || 0
      if (group) groups.set(group, position + 1)
      const photo = node.matches('img,.slider,#sample,.orgCover,.projectPhoto,.servicePhoto,#scene')
      if (node.matches(':focus-within')) continue
      animate(
        node,
        photo ? peel : riseFrames,
        photo ? 460 : 380,
        mobile.matches ? 0 : Math.min(3, position) * 55,
      )
    }
  },
  { rootMargin: '35px' },
)
function prepare(container) {
  container.querySelectorAll('.project,.service').forEach((el) => watch.observe(el))
}
all(
  'section>img,.slider,#sample,h2,.orgCover,.orgList article,.columns>*,.trust>*,#scene,.paper,.letterCard,footer',
).forEach((el) => watch.observe(el))
const key2 = (i) => String(i).padStart(2, '0')
let frame = 0, heroRequest = 0
function slide(n) {
  frame = (frame + n + 3) % 3
  const [pic, title] = [
    ['o3', 'Деревянные окна'],
    ['o5', 'Лестницы'],
    ['o6', 'Интерьеры'],
  ][frame]
  by('track').style.setProperty('--shift', frame * 100 + '%')
  const back = by('back')
  const request = ++heroRequest
  const next = new Image()
  next.srcset = frame ? '' : '/restovratov-demo/o3.webp 1024w, /restovratov-demo/atelier.webp 1920w'
  next.sizes = back.sizes
  next.src = imageSrc(pic)
  next.decode().then(() => {
    if (request !== heroRequest) return
    back.srcset = next.srcset
    back.src = next.src
    back.alt = title
    put('caption', title)
    animate(back, [{ opacity: 0.56 }, { opacity: 1 }], 420)
  }).catch(() => {
    if (request !== heroRequest) return
    back.srcset = ''
    back.src = imageSrc(pic)
    back.alt = title
    put('caption', title)
  })
}
click('next', () => slide(1))
click('prev', () => slide(-1))
const setSplit = ({ target }) => {
  target.closest('.slider').style.setProperty('--x', target.value + '%')
  target.setAttribute('aria-valuetext', `До ${target.value}%, после ${100 - target.value}%`)
}
$('.slider input').oninput = setSplit
const services = [
  [
    'Деревянные окна',
    'w13',
    'Восстанавливаем поверхность рамы и сохраняем рисунок древесины.',
    'Шлифовка, ремонт дефектов и покраска',
    'С покраской от 8 000 ₽/м²',
  ],
  [
    'Покраска окон',
    'w30',
    'Подбираем покрытие под материал и нужный оттенок.',
    'Подготовка профиля, защита откосов и окрашивание',
    'ПВХ и алюминий с реставрацией от 4 500 ₽/м²',
  ],
  [
    'Окна из ПВХ и алюминия',
    'w19',
    'Устраняем продувание и возвращаем створкам плавный ход.',
    'Регулировка, замена уплотнителей и фурнитуры',
    'Регулировка от 1 000 ₽ за створку',
  ],
  [
    'Входные и межкомнатные двери',
    'g350',
    'Восстанавливаем полотно, коробку и декоративные детали.',
    'Ремонт сколов, тонировка и покраска',
    'Деревянные двери от 8 000 ₽/м²',
  ],
  [
    'Реставрация лестниц',
    'o5',
    'Убираем следы износа на деревянных ступенях и перилах.',
    'Циклёвка, шлифовка и обновление покрытия',
    'Покраска ступеней от 5 000 ₽/м²',
  ],
  [
    'Ремонт лестниц',
    's11',
    'Ищем причину скрипа и проверяем соединения.',
    'Переборка, замена ступеней и балясин',
    'Стоимость после осмотра',
  ],
  [
    'Детали интерьера',
    'g90',
    'Обновляем изделия из массива, шпона и МДФ.',
    'Локальный ремонт, патинирование и смена цвета',
    'Стоимость после оценки изделия',
  ],
  [
    'Наружная отделка',
    'g217',
    'Обновляем деревянные элементы фасадов и террас.',
    'Подготовка древесины, покраска и защитная обработка',
    'Стоимость после оценки изделия',
  ],
]
put(
  'serviceList',
  services.map(([title,key,desc,work,cost],i) => `
    <article class="service">
      <div class="servicePhoto">${img(key, 'Пример работы: ' + title)}</div>
      <div class="serviceBody">
        <h3>${title}</h3>
        <p class="serviceDesc">${desc}</p>
        <div class="serviceRate">${cost}</div>
        <button class="toggle" type="button" aria-expanded="false" aria-controls="details${i}">Что входит в работы<span aria-hidden="true"></span></button>
        <div class="details" id="details${i}" inert><div><p>${work}.</p></div></div>
        <button class="btn serviceAction" type="button" data-lead="${title}">Получить оценку</button>
      </div>
    </article>`).join('')
)
prepare(by('serviceList'))
let pinnedService
const serviceCards = all('.service')
function revealService(card, open) {
  card.classList.toggle('expanded', open)
  card.querySelector('.toggle').setAttribute('aria-expanded', String(open))
  card.querySelector('.details').inert = !open
}
serviceCards.forEach(card => {
  const toggle = card.querySelector('.toggle')
  toggle.onclick = () => {
    const open = card !== pinnedService
    if (pinnedService) revealService(pinnedService, false)
    pinnedService = open ? card : null
    revealService(card, open)
  }
  card.onkeydown = e => {
    if (e.key === 'Escape' && card.classList.contains('expanded')) {
      e.stopPropagation()
      pinnedService = null
      revealService(card, false)
      toggle.focus()
    }
  }
})
const projects = [
  {
    type: 'Окна',
    title: 'Дубовые окна чайного домика',
    photos: ['g210', 'g206', 'g205'],
    text: 'Подчеркнули рисунок дуба маслом и воском.',
    work: 'Восстановили поверхность рам и отполировали детали.',
  },
  {
    type: 'Двери',
    title: 'Двери с рельефными филёнками',
    photos: ['g350', 'g337', 'g338', 'g349'],
    text: 'Обновили двери в административном здании в Реутове.',
    work: 'Отремонтировали порталы, покрасили дверные блоки, заменили замки и петли.',
    pair: ['g337', 'g350'],
  },
  {
    type: 'Интерьер',
    title: 'Кухня в винном оттенке',
    photos: ['g14', 'g12', 'g9'],
    text: 'Перекрасили кухонные фасады из массива.',
    work: 'Исправили геометрию дверец, нанесли несколько слоёв лака и отрегулировали ход ящиков.',
  },
  {
    type: 'Окна',
    title: 'Рамы в цвете графита',
    photos: ['g47', 'g46', 'g41'],
    text: 'Обновили алюминиевый профиль.',
    work: 'Устранили дефекты, покрасили рамы и восстановили герметичность стыков.',
  },
  {
    type: 'Лестницы',
    title: 'Поручни загородного дома',
    photos: ['g112', 'g113'],
    text: 'Обновили защитное покрытие деревянных поручней.',
    work: 'В этом же доме восстановили входные двери. В состав работ вошла антисептическая обработка древесины.',
  },
  {
    type: 'Экстерьер',
    title: 'Окна загородного дома',
    photos: ['g217', 'g224'],
    text: 'Покрасили рамы со стороны фасада.',
    work: 'Отремонтировали фурнитуру и восстановили герметичность оконных блоков.',
  },
]
const filters = ['Все', 'Окна', 'Двери', 'Лестницы', 'Интерьер', 'Экстерьер', 'До / После']
put('filters', filters.map((x) => '<button>' + x + '</button>').join(''))
const categories = ['all', 'windows', 'doors', 'stairs', 'interior', 'exterior', 'before-after']
const readCategory = () => Math.max(0, categories.indexOf(new URL(location.href).searchParams.get('works')))
function renderProjects(i) {
  all('#filters button').forEach((b, j) => b.setAttribute('aria-pressed', j === i))
  const shown = projects.filter((p) => !i || p.type === filters[i] || (i === 6 && p.pair?.length === 2 && p.pair.every(k => p.photos.includes(k))))
  put(
    'cards',
    shown
      .map(
        (p) => `<article class="project">
 <div class="projectPhoto">${img(p.photos[0], p.title)}${p.pair ? '<span>До / После</span>' : ''}</div>
 <small>${p.type}</small><h3>${p.title}</h3><p>${p.text}</p>
 <button aria-label="Подробнее о проекте «${p.title}»" data-project="${projects.indexOf(p)}">Подробнее</button></article>`,
      )
      .join(''),
  )
  by('found').textContent = 'Проектов в подборке: ' + shown.length
  prepare(by('cards'))
  all('[data-project]').forEach(
    (card) => (card.onclick = () => openProject(projects[card.dataset.project], i === 6)),
  )
}
all('#filters button').forEach(
  (b, i) =>
    (b.onclick = () => {
      if (readCategory() === i) return
      const url = new URL(location.href)
      if (i) url.searchParams.set('works', categories[i])
      else url.searchParams.delete('works')
      url.hash = 'projects'
      history.pushState(null, '', url)
      renderProjects(i)
    }),
)
addEventListener('popstate', () => {
  if (dialog.open) dialog.close()
  renderProjects(readCategory())
})
renderProjects(readCategory())
function openProject(p, compareFirst) {
  const { type, title, text, photos, work, pair } = p
  show(`<div class="gallery"><div class="viewer">
 <div id="projectPic">${img(photos[0], title, true)}</div>
 <div class="galleryNav"><button id="photoPrev" type="button" aria-label="Предыдущая фотография">‹</button><span id="photoIndex" role="status">Фото 1 из ${photos.length}</span><button id="photoNext" type="button" aria-label="Следующая фотография">›</button></div>
 <div id="thumbs">${photos.map((k, i) => `<button aria-label="Фото ${i + 1} из ${photos.length}">${img(k, '', true)}</button>`).join('')}</div>
 </div><div class="projectInfo"><small>${type}</small><h3>${title}</h3><p>${text} ${work}</p>
 ${pair ? '<button id="pairToggle" class="edit">Сравнить до и после</button><p class="note">Снимки сделаны с разных ракурсов.</p>' : ''}
 <button class="btn" data-lead="${title}">Получить оценку</button></div></div>`)
  let chosen = 0,
    pairing = false
  const thumbs = all('#thumbs button')
  function choose(i) {
    pairing = false
    chosen = (i + photos.length) % photos.length
    if (pair) put('pairToggle', 'Сравнить до и после')
    thumbs.forEach((b, j) => b.setAttribute('aria-pressed', chosen === j))
    put('photoIndex', 'Фото ' + (chosen + 1) + ' из ' + photos.length)
    put('projectPic', img(photos[chosen], title, true))
    prepare(by('projectPic'))
    animate($('#projectPic img'), peel)
  }
  function showPair() {
    if (pairing) {
      choose(chosen)
      return
    }
    pairing = true
    put('photoIndex', 'До / После')
    thumbs.forEach((b) => b.setAttribute('aria-pressed', false))
    const slider = $('#before .slider').cloneNode(true)
    slider.querySelectorAll('img').forEach((el, i) => {
      el.src = imageSrc(pair[1 - i])
      el.removeAttribute('style')
    })
    slider.querySelector('input').value = 50
    setSplit({ target: slider.querySelector('input') })
    slider.querySelector('input').oninput = setSplit
    by('projectPic').replaceChildren(slider)
    put('pairToggle', 'Вернуться к фотографиям')
  }
  thumbs.forEach((b, i) => (b.onclick = () => choose(i)))
  click('photoPrev', () => choose(chosen - 1))
  click('photoNext', () => choose(chosen + 1))
  $('.gallery').onkeydown = (e) => {
    if (e.target.type === 'range') return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      choose(chosen + (e.key === 'ArrowRight' ? 1 : -1))
      thumbs[chosen].focus()
    }
  }
  if (pair) click('pairToggle', showPair)
  if (compareFirst && pair) showPair()
  else {
    thumbs[0].setAttribute('aria-pressed', 'true')
    prepare($('.viewer'))
  }
}
click('letter', () =>
  show(
    '<div class="document"><small>ООО «ВИТРУМ»</small><h3>Благодарственное письмо</h3><a href="https://restovratov.ru/wp-content/uploads/2025/04/letter.png" target="_blank" rel="noopener">Открыть оригинал</a>' +
      img('o12', 'Благодарственное письмо ООО «ВИТРУМ»', true) +
      '</div>',
  ),
)
const steps = [
  ['Диагностика', 'Осматриваем раму, проверяем створки и фурнитуру. Согласуем объём работ.', 'w21'],
  ['Подготовка', 'Закрываем откосы плёнкой, снимаем фурнитуру и старый уплотнитель.', 'w38'],
  ['Шлифовка', 'Снимаем изношенное покрытие и выравниваем поверхность дерева.', 'w29'],
  ['Ремонт', 'Восстанавливаем повреждённые участки и заполняем сколы.', 'w20'],
  ['Герметизация', 'Заделываем щели на стыках акриловым герметиком.', 'w23'],
  ['Покраска', 'Наносим согласованное покрытие на раму и створки.', 'w30'],
  ['Сборка', 'Ставим уплотнитель, возвращаем фурнитуру и регулируем створки.', 'w16'],
  ['Готовое окно', 'Проверяем отделку, плотность прилегания и ход ручек.', 'w25'],
]
put(
  'steps',
  steps
    .map(
      ([name, body], i) =>
        `<button aria-pressed="${!i}"><span>${key2(i + 1)}</span><span>${name}</span><span class="stepText">${body}</span></button>`,
    )
    .join(''),
)
const parts = all('#steps button')
put('stageNext', by('next').innerHTML)
put('stagePrev', by('prev').innerHTML)
put('phaseCopy', steps[0][1])
let current = 0,
  stageRequest = 0,
  manualStage = false
function setStage(i, manual = true) {
  if (manual) manualStage = true
  if (i === current) return
  current = i
  parts.forEach((p, j) => p.setAttribute('aria-pressed', i === j))
  const [title, , pic] = steps[i],
    seq = ++stageRequest
  put('stageNum', key2(i + 1) + ' / 08')
  put('phaseTitle', title)
  put('phaseCopy', steps[i][1])
  $('progress').value = i + 1
  $('.phaseProgress').style.setProperty('--stage-progress', (i + 1) / steps.length)
  animate(by('phaseTitle'), riseFrames, 260)
  animate(by('phaseCopy'), riseFrames, 260)
  animate(parts[i].querySelector('.stepText'), riseFrames, 270)
  const photo = new Image()
  photo.alt = title
  const [width, height] = imageSize(pic)
  photo.width = width
  photo.height = height
  const reveal = async () => {
    try {
      await photo.decode()
    } catch {}
    if (seq !== stageRequest || !photo.naturalWidth) return
    const scene = by('scene'),
      prev = scene.lastElementChild
    while (scene.children.length > 1) scene.firstChild.remove()
    prev.removeAttribute('id')
    prev.alt = ''
    photo.id = 'phase'
    scene.append(photo)
    const anim = animate(photo, [{opacity:0,transform:'scale(1.015)'},{opacity:1,transform:'none'}], 520)
    if (!reduce.matches) {
      scene.classList.remove('polishing')
      requestAnimationFrame(() => { if (seq === stageRequest) scene.classList.add('polishing') })
    }
    if (anim)
      anim.finished.then(
        () => prev.remove(),
        () => prev.remove(),
      )
    else prev.remove()
  }
  photo.onload = reveal
  photo.onerror = async () => {
    photo.onerror = null
    const replacement = await fallback(pic)
    if (seq !== stageRequest) return
    if (replacement) photo.src = replacement
    else by('phase').alt = 'Фото этапа временно недоступно'
  }
  photo.src = imageSrc(pic)
}
parts.forEach((p, i) => (p.onclick = () => setStage(i)))
click('stageNext', () => setStage((current + 1) % steps.length))
click('stagePrev', () => setStage((current + steps.length - 1) % steps.length))
by('steps').addEventListener('keydown', (e) => {
  if (!['ArrowLeft','ArrowUp','ArrowRight','ArrowDown','Home','End'].includes(e.key)) return
  const index = parts.indexOf(e.target.closest('button'))
  if (index < 0) return
  e.preventDefault()
  const next = e.key === 'Home' ? 0 : e.key === 'End' ? steps.length - 1 :
    (index + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1) + steps.length) % steps.length
  setStage(next)
  parts[next].focus()
})
let ticking = false,
  processInView = false,
  stagesWarmed = false
const processWatcher = new IntersectionObserver(
  (entries) => {
    processInView = entries[0].isIntersecting
    if (!processInView) manualStage = false
    if (processInView && !stagesWarmed) {
      stagesWarmed = true
      for (const [, , k] of steps) {
        const pic = new Image()
        pic.fetchPriority = 'low'
        pic.src = imageSrc(k)
      }
    }
  },
  { rootMargin: '500px' },
)
processWatcher.observe(by('process'))
const navLinks = all('#nav a[href^="#"]')
const navTargets = navLinks.map(link => document.querySelector(link.hash))
let activeNav = -2
function scrollView() {
  ticking = false
  const y = mobile.matches ? by('content').scrollTop : scrollY
  const headerBottom = header.getBoundingClientRect().bottom
  const hero = by('top')
  const coverVisible = hero.getBoundingClientRect().bottom > headerBottom
  let nextActive = -1
  navTargets.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= headerBottom + 55) nextActive = index
  })
  const scroller = mobile.matches ? by('content') : document.documentElement
  if (scroller.scrollHeight - (y + scroller.clientHeight) < 12) nextActive = navLinks.length - 1
  if (nextActive !== activeNav) {
    navLinks.forEach((link,index) => index === nextActive ? link.setAttribute('aria-current','location') : link.removeAttribute('aria-current'))
    activeNav = nextActive
  }
  header.classList.toggle('is-scrolled', y > 18)
  if (!reduce.matches && !mobile.matches && coverVisible)
    by('back').style.setProperty('--photo-shift', Math.min(12, y * .025) + 'px')
  else by('back').style.removeProperty('--photo-shift')
  if (!mobile.matches && processInView && !manualStage && !reduce.matches &&
      !by('steps').matches(':focus-within') && !dialog.open) {
    const box = by('steps').getBoundingClientRect(), line = innerHeight * 0.49
    if (box.top < line && box.bottom > line) {
      const i = parts.findIndex(p => p.getBoundingClientRect().bottom >= line)
      if (i >= 0) setStage(i, false)
    }
  }
}
function schedule() {
  if (!ticking) {
    ticking = true
    requestAnimationFrame(scrollView)
  }
}
reduce.addEventListener('change', () => {
  if (reduce.matches) {
    document.getAnimations().filter(a => a.id === 'atelier').forEach(a => a.cancel())
    cancelAnimationFrame(countFrame)
    if (finalPrice) by('sum').textContent = finalPrice
    by('scene').classList.remove('polishing')
  }
  schedule()
})
addEventListener('resize', schedule, { passive: true })
addEventListener('scroll', schedule, { passive: true })
by('content').addEventListener('scroll', schedule, { passive: true })
schedule()
const types = ['Окно', 'Дверь', 'Лестница', 'Интерьер', 'Экстерьер'],
  materials = ['Массив', 'Шпон', 'МДФ', 'ПВХ', 'Алюминий', 'Другое'],
  damage = [
    'Изношено покрытие',
    'Скол или царапина',
    'Много дефектов поверхности',
    'Перекосы и трещины',
    'Нужен осмотр',
  ]
const select = (name, options) =>
  '<label>' +
  name +
  '<select name="' +
  name +
  '">' +
  options.map((t) => '<option>' + t + '</option>').join('') +
  '</select></label>'
const field = (name, attrs = '') =>
  '<label>' +
  name +
  '<input required ' +
  (attrs.includes('type=') ? '' : 'maxlength="120" pattern=".*\\S.*"') +
  ' name="' +
  name +
  '" ' +
  attrs +
  '></label>'
const basic = select('Изделие', types) + select('Материал', materials) + select('Состояние', damage)
document.addEventListener('change', (e) => {
  const field = e.target
  if (field.type !== 'file') return
  const items = [...field.files]
  const msg =
    items.length > 5 || items.reduce((n, f) => n + f.size, 0) > 11 * 1024 * 1024
      ? 'Выберите до 5 файлов общим размером до 11 МБ.'
      : items.some((f) => !['image/png', 'image/jpeg', 'image/webp', 'application/pdf'].includes(f.type))
        ? 'Подойдут JPG, PNG, WebP или PDF.'
        : ''
  field.setCustomValidity(msg)
  field.closest('.upload').querySelector('output').textContent =
    msg || items.map((f) => f.name).join(' · ') || 'Файлы не выбраны'
  if (msg) field.reportValidity()
})
const files =
  '<label class="full upload">Фото или ТЗ · до 5 файлов, всего до 11 МБ<span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 13l8-8a3 3 0 0 1 4 4L10 19a5 5 0 0 1-7-7L14 1M7 14a1.5 1.5 0 0 0 2 2l9-9"/></svg>Прикрепить файлы<input type="file" name="Вложения" accept="image/jpeg,image/png,image/webp,application/pdf" multiple></span><output aria-live="polite">Файлы не выбраны</output></label>'
const city = field('Город', 'autocomplete="off"'),
  person =
    field('Имя', 'autocomplete="off"') +
    '<label>Телефон<input type="tel" inputmode="tel" name="Телефон" required autocomplete="off" placeholder="+7 900 000-00-00…" pattern="\\+?[0-9 \\(\\)\\-]{10,25}"></label>'
const count = (v) =>
  'type="number" inputmode="numeric" autocomplete="off" min="1" max="10000" value="' + v + '"'
put(
  'estimate',
  '<div class="full calcHeading"><h3>Параметры изделия</h3><div class="calcProgress" aria-label="Заполнение калькулятора"><span id="calcProgressText">Заполнено 2 из 3 разделов</span><div class="calcTrack" aria-hidden="true"><i></i><i></i><i></i></div></div></div>' +
    '<p class="full form-subheading">Изделие и материал</p>' +
    basic +
    select('Покрытие', ['Подобрать', 'Эмаль', 'Лак', 'Масло']) +
    '<p class="full form-subheading">Размеры одной поверхности</p><p class="full field-help" id="dimensionHint">Укажите ширину и высоту или длину в сантиметрах.</p>' +
    field('Количество', count(1)) +
    field('Ширина, см', count(120)) +
    field('Высота или длина, см', count(150)) +
    '<p class="full form-subheading">Город и фотографии</p>' +
    city +
    files +
    '<button class="btn full">Рассчитать стоимость</button>',
)
const calc = by('estimate'),
  currency = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }),
  money = (n) => currency.format(Math.ceil(n))
function syncCalcProgress() {
  const dimensions = [...calc.querySelectorAll('input[type=number]')].every(x => x.validity.valid)
  const cityInput = calc.elements.namedItem('Город')
  const complete = [true, dimensions, cityInput.validity.valid && !!cityInput.value.trim()]
  const total = complete.filter(Boolean).length
  by('calcProgressText').textContent = 'Заполнено ' + total + ' из 3 разделов'
  all('.calcTrack i').forEach((el,i) => el.classList.toggle('done',complete[i]))
  const stairs = calc.elements.namedItem('Изделие').value === 'Лестница'
  by('dimensionHint').textContent = stairs ? 'Введите ширину и длину ступени, а также количество ступеней.' : 'Укажите ширину и высоту или длину в сантиметрах.'
}
calc.addEventListener('input', syncCalcProgress)
calc.addEventListener('change', syncCalcProgress)
syncCalcProgress()
let finalPrice = '',
  countFrame = 0
function calculate() {
  const selects = [...calc.querySelectorAll('select')],
    [t, m] = selects.map((e) => e.selectedIndex),
    [n, w, h] = [...calc.querySelectorAll('input[type=number]')].map((e) => e.valueAsNumber)
  const [type, material, state, finish] = selects.map((e) => e.value)
  const price = [[8000, 0, 0, 4500, 4500], [8000, 0, 0, 5000], [5000]][t]?.[m]
  const area = (n * w * h) / 10000
  const total = Math.ceil((n * w * h * price) / 10000)
  finalPrice = price ? 'От ' + money(total) : 'По результатам осмотра'
  const items = [
    ['Изделие', type],
    ['Материал', material],
    ['Состояние', state],
    ['Покрытие', finish],
    [t === 2 ? 'Ступень' : 'Размеры', w + ' × ' + h + ' см'],
    ['Количество', n + ' шт.'],
    ['Площадь', area.toLocaleString('ru-RU', { maximumFractionDigits: 4 }) + ' м²'],
    ['Город', calc.elements.namedItem('Город').value.trim()],
  ]
  by('params').replaceChildren()
  for (const [term, val] of items) {
    const dt = document.createElement('dt'),
      dd = document.createElement('dd')
    dt.textContent = term
    dd.textContent = val
    by('params').append(dt, dd)
  }
  calc.hidden = true
  by('result').hidden = false
  put(
    'rate',
    price
      ? (t === 2 ? 'Покраска ступеней' : 'Реставрация и покраска') +
          ' по ставке от ' +
          money(price) +
          '/м². Верхняя граница зависит от состояния и покрытия.'
      : 'Для этого материала или изделия в прайсе нет ставки за квадратный метр. Приложите фото для индивидуальной оценки.',
  )
  $('#result .quote small').textContent = price ? 'Предварительная нижняя граница' : 'Индивидуальная оценка'
  by('sum').textContent = finalPrice
  by('amount').textContent = finalPrice
  cancelAnimationFrame(countFrame)
  if (price && !reduce.matches) {
    const start = performance.now()
    function tick(time) {
      const ratio = Math.min(1, Math.max(0, (time - start) / 520))
      by('sum').textContent = 'От ' + money(Math.round(total * (1 - (1 - ratio) ** 3)))
      if (ratio < 1) countFrame = requestAnimationFrame(tick)
    }
    countFrame = requestAnimationFrame(tick)
  }
  animate(by('result'), riseFrames, 370)
  $('#result h3').focus({ preventScroll: true })
  by('result').scrollIntoView({ block: 'start', behavior: reduce.matches ? 'instant' : 'smooth' })
}
calc.onsubmit = (e) => {
  e.preventDefault()
  calculate()
}
click('editCalc', () => {
  cancelAnimationFrame(countFrame)
  by('result').hidden = true
  calc.hidden = false
  animate(calc, riseFrames, 290)
  calc.querySelector('select').focus({ preventScroll: true })
  $('.paper').scrollIntoView({ block: 'start' })
})
function fromCalc(title) {
  const data = new FormData(calc)
  data.set('Ориентир', finalPrice)
  lead(title, data)
}
click('sendCalc', () => fromCalc('Оценка по расчёту'))
click('consult', () => fromCalc('Консультация по расчёту'))
put(
  'choices',
  select('Образец', ['Окно', 'Дверь']) +
    select('Покрытие', ['Натуральное дерево', 'Лак', 'Краска']) +
    select('Финиш', ['Светлый', 'Тёмный', 'Матовый']),
)
const colors = [
  [
    ['Дуб', '#b68045'],
    ['Орех', '#74442d'],
    ['Вишня', '#913e2b'],
    ['Ясень', '#c2ad92'],
  ],
  [
    ['Янтарный', '#c88331'],
    ['Медовый', '#be995c'],
    ['Махагон', '#74251b'],
    ['Дымчатый', '#71665e'],
  ],
  [
    ['Шалфей', '#83907d'],
    ['Молочный', '#e8d9bf'],
    ['Графит', '#414447'],
    ['Индиго', '#354965'],
    ['Бордо', '#752f35'],
  ],
]
let tone = 0,
  selection = ''
function paint() {
  const [obj, coat, finish] = all('#choices select'),
    palette = colors[coat.selectedIndex],
    sample = by('sample')
  put(
    'swatches',
    palette
      .map(
        ([name, c], i) =>
          '<button style="--c:' +
          c +
          '" aria-label="' +
          name +
          '" aria-pressed="' +
          (i === tone) +
          '"></button>',
      )
      .join(''),
  )
  all('#swatches button').forEach(
    (b, i) =>
      (b.onclick = () => {
        if (tone === i) return
        tone = i
        paint()
        all('#swatches button')[i].focus()
      }),
  )
  const desired = '/restovratov-demo/' + (obj.selectedIndex ? 'g350' : 'w17') + '.webp'
  if (!sample.querySelector('img').src.endsWith(desired)) {
    sample.querySelector('img').src = desired
    sample.querySelector('canvas').width = 1
  }
  sample.querySelector('img').alt = obj.selectedIndex ? 'Цвет двери' : 'Цвет оконной рамы'
  sample.style.setProperty('--tone', palette[tone][1])
  sample.querySelector('img').onload = renderWood
  if (sample.querySelector('img').complete && sample.querySelector('img').naturalWidth) renderWood()
  function renderWood() {
    const source = sample.querySelector('img'),
      canvas = sample.querySelector('canvas'),
      ctx = canvas.getContext('2d', { willReadFrequently: true })
    const previous = sample.querySelector('.past')
    if (previous) previous.remove()
    let copy
    if (canvas.dataset.painted && !reduce.matches && canvas.width > 1) {
      copy = document.createElement('canvas')
      copy.width = canvas.width
      copy.height = canvas.height
      copy.className = 'past'
      copy.setAttribute('aria-hidden', 'true')
      copy.getContext('2d').drawImage(canvas, 0, 0)
      sample.append(copy)
    }
    canvas.width = source.naturalWidth
    canvas.height = source.naturalHeight
    ctx.drawImage(source, 0, 0)
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height),
      data = pixels.data
    const rgb = palette[tone][1]
      .slice(1)
      .match(/../g)
      .map((h) => parseInt(h, 16))
    const isDoor = obj.selectedIndex === 1,
      width = canvas.width,
      height = canvas.height,
      opacity = [0.82, 0.7, 0.98][coat.selectedIndex],
      scale = rgb.map((v) => 0.58 + v / 360)
    const [light, contrast] = [
      [1.24, 1],
      [0.65, 0.96],
      [0.98, 0.75],
    ][finish.selectedIndex]
    const lit = rgb.map((v) => v * light)
    for (let i = 0; i < data.length; i += 4) {
      if (isDoor) {
        const y = Math.floor(i / 4 / width) / height,
          x = ((i / 4) % width) / width
        if (y < 0.128 - 0.025 * x || y > 0.888 || x < 0.184 + 0.08 * y || x > 0.802 - 0.063 * y) continue
      }
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2],
        lum = 0.25 * r + 0.65 * g + 0.1 * b
      const wood = Math.min(1, Math.max(0, (r - b - 5) / 22)) * Math.min(1, lum / 32, (255 - lum) / 24)
      const amount = wood * opacity
      const grain = (lum - 130) * contrast
      for (let j = 0; j < 3; j++)
        data[i + j] =
          data[i + j] * (1 - amount) + amount * Math.max(0, Math.min(255, lit[j] + grain * scale[j]))
    }
    ctx.putImageData(pixels, 0, 0)
    canvas.dataset.painted = 'yes'
    if (copy)
      animate(copy, [{ opacity: 1 }, { opacity: 0 }], 380)?.finished.then(
        () => copy.remove(),
        () => copy.remove(),
      )
    else animate(canvas, [{ opacity: 0.3 }, { opacity: 1 }], 330)
  }
  selection = [obj.value, coat.value, finish.value, palette[tone][0]].join(' · ')
  put('shade', palette[tone][0])
}
by('choices').onchange = (e) => {
  if (e.target.name === 'Покрытие') tone = 0
  paint()
}
paint()
click('pick', () => lead(selection))
put('compare', select('Изделие', types) + '<table aria-label="Сравнение реставрации и замены"></table>')
function compare() {
  let i = $('#compare select').selectedIndex
  $('table').innerHTML = [
    ['Критерий', 'Реставрация', 'Замена'],
    [
      'Конструкция',
      ['Сохраняем раму', 'Сохраняем полотно', 'Сохраняем марши', 'Сохраняем детали', 'Сохраняем основу'][i],
      'Новая конструкция',
    ],
    ['Срок службы', 'Зависит от состояния основы и ухода', 'Зависит от материала и монтажа'],
    ['Расходы', 'Возможна экономия на материале', 'Изготовление, доставка и установка'],
    [
      'Сложность и сроки',
      [
        'Ремонт и сушка рам',
        'Подгонка и покрытие',
        'Переборка ступеней',
        'Локальная отделка',
        'Обработка по погоде',
      ][i],
      'Демонтаж и ожидание нового изделия',
    ],
  ]
    .map(
      (r, j) =>
        '<tr>' +
        r
          .map((v, k) =>
            j && k
              ? `<td><span aria-hidden="true">${k === 1 ? 'Реставрация' : 'Замена'}</span>${v}</td>`
              : `<th scope="${j ? 'row' : 'col'}">${v}</th>`,
          )
          .join('') +
        '</tr>',
    )
    .join('')
}
$('#compare select').onchange = compare
compare()
const endForm =
  '<label class="full">Комментарий или описание задачи<textarea autocomplete="off" maxlength="1800" name="Комментарий"></textarea></label><p class="demo-note">Демонстрационная версия. Используйте только тестовые данные. Введённые данные и файлы не отправляются и не сохраняются.</p><label class="check full"><input type="checkbox" required name="Согласие"> <span>Подтверждаю, что использую только тестовые данные</span></label><p class="error" role="alert"></p><button class="btn full">Проверить демозаявку</button>'

let errorIndex = 0
function clearFieldError(input) {
  if (!input.matches('select,textarea,input')) return
  const hint =
    input.type === 'checkbox' ? input.parentNode.querySelector('.fieldError') : input.nextElementSibling
  if (hint?.classList.contains('fieldError')) hint.remove()
  input.removeAttribute('aria-invalid')
  input.removeAttribute('aria-describedby')
}
function markError(field, message) {
  clearFieldError(field)
  const hint = document.createElement('span')
  hint.className = 'fieldError'
  hint.id = 'hint' + ++errorIndex
  hint.setAttribute('role', 'alert')
  hint.textContent = message
  if (field.type === 'checkbox') field.closest('label').append(hint)
  else field.after(hint)
  field.setAttribute('aria-invalid', 'true')
  field.setAttribute('aria-describedby', hint.id)
}
document.addEventListener('change', ({target}) => { if(target.matches('select,input[type=checkbox]')) clearFieldError(target) })
document.addEventListener('input', ({ target }) => {
  if (target.type === 'tel') target.setCustomValidity('')
  clearFieldError(target)
})
document.addEventListener(
  'invalid',
  (e) => {
    const field = e.target
    if (!field.form || field.type === 'file') return
    const msg =
      field.type === 'tel'
        ? 'Укажите телефон из 10–15 цифр.'
        : field.type === 'checkbox'
          ? 'Подтвердите согласие для сохранения заявки.'
          : field.type === 'email'
            ? 'Укажите адрес почты в формате name@example.ru.'
            : field.type === 'number'
              ? 'Введите целое число от 1 до 10 000.'
              : 'Заполните поле «' + field.closest('label').firstChild.textContent.trim() + '».'
    e.preventDefault()
    markError(field, msg)
    const first = field.form.querySelector(':invalid:not([disabled])')
    if (first === field) field.focus()
  },
  true,
)
function submit(form, subject, extra) {
  form.onsubmit = async (e) => {
    e.preventDefault()
    const err = form.querySelector('.error'),
      btn = form.querySelector('button.btn.full')
    const data = new FormData(form)
    if (extra)
      for (const [k, v] of extra)
        if ((k === 'Вложения' && v.size) || (!data.has(k) && k !== 'Вложения' && v)) data.append(k, v)
    data.set('Услуга', subject)
    const uploads = data.getAll('Вложения')
    if (uploads.length > 5 || uploads.reduce((sum, f) => sum + f.size, 0) > 11 * 1024 * 1024) {
      err.textContent = 'Выберите до 5 файлов общим размером до 11 МБ.'
      return
    }
    if (!/^\d{10,15}$/.test(data.get('Телефон').replace(/\D/g, ''))) {
      const phone = form.elements.namedItem('Телефон')
      markError(phone, 'Укажите телефон из 10–15 цифр.')
      phone.focus()
      return
    }
    if (btn.disabled) return
    const submitLabel = btn.textContent
    btn.disabled = true
    btn.textContent = 'Проверяем…'
    btn.setAttribute('aria-busy', 'true')
    if (form.id === 'wizard') by('return').disabled = true
    err.textContent = 'Проверяем…'
    try {
      // Static demo: no requests, no browser storage, no network transmission.
      const result = { id: 'DEMO-' + crypto.randomUUID().slice(0, 8).toUpperCase() }
      if (form.isConnected && dialog.open)
        show(
          '<div class="success-mark" aria-hidden="true">✓</div><h3>Демозаявка проверена</h3><p role="status">Номер заявки — ' +
            result.id +
            '. Данные и файлы не сохранены и не отправлены.</p><button class="btn" onclick="this.closest(\'dialog\').close()">Закрыть</button>',
        )
    } catch {
      err.textContent = 'Не удалось создать демонстрационную квитанцию. Попробуйте ещё раз.'
    } finally {
      btn.disabled = false
      btn.textContent = submitLabel
      btn.removeAttribute('aria-busy')
      if (form.isConnected && form.id === 'wizard') by('return').disabled = false
    }
  }
}
function lead(title, extra) {
  const org = title === 'Смета для организации'
  show(
    '<h3>' +
      title +
      '</h3><form id="lead">' +
      (org
        ? field('Название организации', 'autocomplete="organization"') +
          field('Тип объекта', 'autocomplete="off"') +
          field('Электронная почта', 'type="email" autocomplete="email" spellcheck="false"')
        : '') +
      (extra ? '<details class="full carried-calc" id="carriedCalc"><summary><span>Параметры из расчёта</span><strong id="carriedPrice"></strong></summary><dl id="carriedParams"></dl></details>' : '') +
      person +
      city +
      (!extra?.get('Вложения')?.size ? files : '<p class="full carried-files">К заявке приложим файлы из расчёта.</p>') +
      endForm +
      '</form>',
  )
  const f = by('lead')
  if (org) f.querySelector('input[name=Имя]').parentElement.firstChild.textContent = 'Контактное лицо'
  if (extra) {
    f.elements.namedItem('Город').value = extra.get('Город')
    by('carriedCalc').open = !mobile.matches
    by('carriedPrice').textContent = extra.get('Ориентир') || ''
    const summary = by('carriedParams')
    for (const [k,v] of extra) {
      if (typeof v !== 'string' || !v || k === 'Город' || k === 'Ориентир') continue
      const dt=document.createElement('dt'), dd=document.createElement('dd')
      dt.textContent=k; dd.textContent=v; summary.append(dt,dd)
    }
    const names=extra.getAll('Вложения').filter(x => x.size).map(x => x.name)
    if (names.length) f.querySelector('.carried-files').textContent='Прикреплено из расчёта: '+names.join(', ')
  }
  submit(f, title, extra)
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-lead]')
  if (btn) lead(btn.dataset.lead)
})
click('quiz', () => {
  const blocks = [
    select('Что нужно восстановить?', types),
    select('Материал', materials),
    select('Повреждения', damage),
    city,
    files,
    person,
  ]
  show(
    '<small role="status" id="stage"></small><h3>Подбор услуги</h3><form id="wizard">' +
      blocks.map((x) => '<div class="full panel">' + x + '</div>').join('') +
      '<div class="full panel" id="answer">' +
      endForm +
      '</div><div class="row"><button id="return" type="button">Назад</button><button type="button" class="btn" id="advance">Далее</button></div></form>',
  )
  let index = 0
  const form = by('wizard'),
    panels = all('.panel')
  function update(moveFocus = true) {
    panels.forEach((p, i) => {
      p.hidden = i !== index
      p.querySelectorAll('input,textarea,select').forEach((x) => (x.disabled = i > index))
    })
    by('advance').textContent = index === 5 ? 'Посмотреть итог' : 'Далее'
    put('stage', index < 6 ? 'Шаг ' + (index + 1) + ' из 6' : 'По вашим ответам')
    by('return').hidden = index === 0
    by('advance').hidden = index === 6
    dialog.scrollTop = 0
    form.onsubmit = (e) => {
      e.preventDefault()
      by('advance').click()
    }
    if (index === 6) {
      const [object, material, issue] = form.querySelectorAll('select')
      const result =
        material.selectedIndex === 5
          ? 'Нужна диагностика'
          : [
              'Покраска',
              'Локальный ремонт',
              'Реставрация',
              'Комплексное восстановление',
              'Нужна диагностика',
            ][issue.selectedIndex]
      $('#inside h3').textContent = object.value + ' · ' + result.toLocaleLowerCase('ru')
      submit(form, result + ' (по ответам)')
    } else $('#inside h3').textContent = 'Подбор услуги'
    if (moveFocus) {
      const next = panels[index].querySelector('select, input, textarea')
      if (mobile.matches) {
        $('#inside h3').tabIndex = -1
        $('#inside h3').focus({ preventScroll: true })
      } else next?.focus({ preventScroll: true })
      animate(panels[index], riseFrames, 240)
    }
  }
  click('return', () => {
    index = Math.max(0, index - 1)
    update()
  })
  click('advance', () => {
    if (index >= 6 || !form.reportValidity()) return
    if (index === 5 && !/^\d{10,15}$/.test(form.elements.namedItem('Телефон').value.replace(/\D/g, ''))) {
      const f = form.elements.namedItem('Телефон')
      f.setCustomValidity('Введите 10–15 цифр')
      f.reportValidity()
      return
    }
    index++
    update()
  })
  update(false)
})
