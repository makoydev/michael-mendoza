import { lifts } from './lifts.js'

const page = document.getElementById('page')
const find = selector => page.querySelector(selector)
const findAll = selector => [...page.querySelectorAll(selector)]
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

// The dot: one circle that travels between the marks ([data-a]) as the page scrolls.
// Without JavaScript or with reduced motion, each mark shows its own still dot.
const mover = find('[data-mover]')
const plate = mover.querySelector('.d-plate')
const moverEye = mover.querySelector('.d-eye')
const moverView = moverEye.querySelector('img')
const view = find('[data-view]')
const marks = findAll('[data-a]')
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value))
const ease = t => t * t * (3 - 2 * t)
let queued = false

function placeDot() {
  queued = false
  if (reducedMotion.matches) return page.classList.remove('live')
  const top = page.getBoundingClientRect().top
  const lastScroll = page.offsetHeight - innerHeight
  const points = marks.map(mark => {
    const box = mark.getBoundingClientRect()
    const y = box.top + box.height / 2 - top
    return {
      x: box.left + box.width / 2,
      y,
      width: mark.offsetWidth,
      isPlate: 'plate' in mark.dataset,
      isEye: 'eye' in mark.dataset,
      at: clamp(y - innerHeight / 2, 0, lastScroll),
      // The dot rests on the eyepiece for a while, so there's time to look around.
      rest: 'eye' in mark.dataset ? innerHeight * 0.3 : 0,
    }
  })
  let i = 0
  while (i < points.length - 2 && -top > points[i + 1].at) i++
  const [from, to] = [points[i], points[i + 1]]
  const start = from.at + from.rest
  const end = to.at - to.rest
  const t = clamp((-top - start) / Math.max(1, end - start))
  const mix = (a, b) => a + (b - a) * ease(t)
  // On long trips the dot shrinks on the way, so it doesn't cover the page.
  const isLong = from.isEye || to.at - from.at > innerHeight * 1.6
  const width = mix(from.width, to.width) * (isLong ? 1 - 0.72 * Math.sin(Math.PI * t) : 1)
  const x = mix(from.x, to.x) - width / 2
  const y = mix(from.y, to.y) - width / 2
  mover.style.width = mover.style.height = width + 'px'
  mover.style.transform = `translate(${x}px, ${y}px)`

  // Near Strength Block it rolls in and turns into a weight plate.
  const plateness = to.isPlate ? (t - 0.55) / 0.4 : from.isPlate ? 1 - t * 2.4 : 0
  const turn = to.isPlate ? (t - 1) * 420 : from.isPlate ? t * 420 : 0
  plate.style.opacity = clamp(plateness)
  plate.style.transform = `rotate(${turn}deg)`

  // On the binoculars it opens up and shows the view.
  const openness = to.isEye ? (t - 0.74) / 0.26 : from.isEye ? 1 - t * 4 : 0
  if (to.isEye && !moverView.src) moverView.src = view.src
  moverEye.style.setProperty('--open', ease(clamp(openness)))
}

function queueDot() {
  if (queued) return
  queued = true
  requestAnimationFrame(placeDot)
}

addEventListener(
  'scroll',
  () => {
    if (!reducedMotion.matches) page.classList.add('live')
    queueDot()
  },
  { passive: true },
)
addEventListener('resize', queueDot)

// The ninja: the idle loop plays by itself, and the buttons play the game's own moves.
// `hit` is the frame where a move lands and cuts the dot in half.
const moves = {
  attack: { src: 'images/ninja-attack.webp', frames: 12, columns: 4, fps: 24, hit: 4 },
  gale: { src: 'images/ninja-gale-slash.webp', frames: 20, columns: 4, fps: 20, hit: 7 },
  earth: { src: 'images/ninja-scorched-earth.webp', frames: 23, columns: 5, fps: 18 },
  victory: { src: 'images/ninja-victory.webp', frames: 22, columns: 5, fps: 18, hold: 500 },
}
const ninja = find('[data-ninja]')
const sprite = find('[data-sprite]')
const moveButtons = findAll('[data-move]')
const loading = {}
let latest = 0

function load(name) {
  loading[name] ??= new Promise(done => {
    const image = new Image()
    image.onload = () => done(true)
    image.onerror = () => {
      delete loading[name]
      done(false)
    }
    image.src = moves[name].src
  })
  return loading[name]
}

async function play(button) {
  const { src, frames, columns, fps, hit, hold = 60 } = moves[button.dataset.move]
  const id = ++latest
  const loaded = await load(button.dataset.move)
  if (!loaded || id !== latest) return

  const rows = Math.ceil(frames / columns)
  const show = frame => {
    const x = ((frame % columns) * 100) / (columns - 1)
    const y = (Math.floor(frame / columns) * 100) / (rows - 1)
    sprite.style.backgroundPosition = `${x}% ${y}%`
  }
  const finish = () => {
    if (id !== latest) return
    ninja.classList.remove('act')
    button.classList.remove('on')
  }
  moveButtons.forEach(other => other.classList.toggle('on', other === button))
  sprite.style.backgroundImage = `url(${src})`
  sprite.style.backgroundSize = `${columns * 100}% ${rows * 100}%`
  show(reducedMotion.matches ? (hit ?? frames >> 1) : 0)
  ninja.classList.add('act')
  if (reducedMotion.matches) return setTimeout(finish, 1200)

  const start = performance.now()
  let hasCut = false
  const tick = now => {
    if (id !== latest) return
    const frame = Math.max(0, Math.floor(((now - start) / 1000) * fps))
    if (hit && frame >= hit && !hasCut) {
      hasCut = true
      page.classList.add('cut')
      setTimeout(() => page.classList.remove('cut'), 260)
    }
    if (frame >= frames) return setTimeout(finish, hold)
    show(frame)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

for (const button of moveButtons) {
  button.addEventListener('pointerenter', () => load(button.dataset.move))
  button.addEventListener('click', () => play(button))
}

// The binoculars: each button points them at something else.
const looks = {
  mbs: {
    alt: 'Marina Bay Sands at night, seen through the eyepiece',
    seen: '12 km away, at 47 times power.',
  },
  moon: {
    alt: 'The Moon, seen through the eyepiece',
    seen: 'Lit from NASA elevation data.',
  },
  birds: {
    alt: 'Kingfishers on a branch, seen through the eyepiece',
    seen: 'Photo taken in Singapore by Samuel Lee on iNaturalist (CC BY 4.0), edited.',
  },
  orion: {
    alt: 'The Orion Nebula, seen through the eyepiece',
    seen: 'It gets brighter as your eyes get used to the dark.',
  },
}
const lookButtons = findAll('[data-look]')
let latestLook = 0

async function look(name) {
  const id = ++latestLook
  const src = `images/bt-${name}.webp`
  lookButtons.forEach(button => button.setAttribute('aria-pressed', button.dataset.look === name))
  find('[data-seen]').textContent = looks[name].seen
  find('[data-open]').href = `giant-bt/?look=${name}`
  page.classList.add('blink')
  const picture = new Image()
  picture.src = src
  const faded = new Promise(done => setTimeout(done, 180))
  await Promise.all([picture.decode().catch(() => {}), faded])
  if (id !== latestLook) return
  view.src = moverView.src = src
  view.alt = looks[name].alt
  page.classList.remove('blink')
}

for (const button of lookButtons) {
  button.addEventListener('click', () => look(button.dataset.look))
}

// The bar: the same plate sums as Strength Block, on a 20 kg bar.
const plates = [
  { kg: 25, height: 240, width: 38, color: '#f2371f' },
  { kg: 20, height: 240, width: 34, color: '#0c0d12' },
  { kg: 15, height: 196, width: 30, color: '#fff' },
  { kg: 10, height: 156, width: 26, color: '#f2371f' },
  { kg: 5, height: 116, width: 22, color: '#0c0d12' },
  { kg: 2.5, height: 88, width: 18, color: '#fff' },
  { kg: 1.25, height: 66, width: 14, color: '#f2371f' },
]
const svg = 'http://www.w3.org/2000/svg'
const barWidth = 1360
let weight = 100

function make(tag, attributes) {
  const element = document.createElementNS(svg, tag)
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
  return element
}

function drawBar() {
  let left = (weight - 20) / 2
  const side = []
  for (const item of plates) {
    while (left >= item.kg) {
      side.push(item)
      left -= item.kg
    }
  }
  find('[data-kg]').textContent = weight
  find('[data-per]').textContent = side.length
    ? 'Per side: ' + side.map(item => item.kg).join(' + ')
    : 'Just the bar'

  let edge = 424
  const drawn = side.flatMap(({ height, width, color }) => {
    const x = edge - width
    edge = x - 4
    return [x, barWidth - x - width].map(at =>
      make('rect', {
        x: at,
        y: 125 - height / 2,
        width,
        height,
        rx: Math.min(12, width / 3),
        fill: color,
      }),
    )
  })
  find('[data-plates]').replaceChildren(...drawn)
}

for (const button of findAll('[data-step]')) {
  button.addEventListener('click', () => {
    weight = clamp(weight + Number(button.dataset.step), 20, 260)
    drawBar()
  })
}
drawBar()

// The lift demos: each path moves between the poses in lifts.js.
const number = /-?\d*\.?\d+/g
const figures = findAll('[data-lift]').map(element => {
  const { seconds, times, prop, paths } = lifts[element.dataset.lift]
  const add = (part, d) => {
    const path = make('path', { class: part, d })
    element.append(path)
    return path
  }
  add('floor', 'M4 96.5H116')
  if (prop) add('prop', prop)
  return {
    seconds,
    times,
    parts: paths.map(({ part, poses }) => ({
      path: add(part, poses[0]),
      poses: poses.map(pose => pose.match(number).map(Number)),
      commands: poses[0].split(number),
    })),
  }
})

function pose({ seconds, times, parts }, now) {
  const t = ((now / 1000) % seconds) / seconds
  let i = 0
  while (i < times.length - 2 && t > times[i + 1]) i++
  const gap = times[i + 1] - times[i]
  const mix = gap > 0 ? clamp((t - times[i]) / gap) : 0
  for (const { path, poses, commands } of parts) {
    // Number() drops the trailing zeros, because the flags in an arc must stay plain 0 or 1.
    const values = poses[i].map((from, n) =>
      Number((from + (poses[i + 1][n] - from) * mix).toFixed(2)),
    )
    path.setAttribute(
      'd',
      commands.map((command, n) => (command || ' ') + (values[n] ?? '')).join(''),
    )
  }
}

// The demos only run while they're on screen.
let running = false
let visible = false
function run(now) {
  running = visible && !reducedMotion.matches
  if (!running) return
  figures.forEach(figure => pose(figure, now))
  requestAnimationFrame(run)
}
function startRunning() {
  if (running) return
  running = true
  requestAnimationFrame(run)
}
new IntersectionObserver(entries => {
  visible = entries.some(entry => entry.isIntersecting)
  if (visible) startRunning()
}).observe(find('.d-lab'))
reducedMotion.addEventListener('change', () => {
  queueDot()
  startRunning()
})
