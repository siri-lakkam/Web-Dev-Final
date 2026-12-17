const NS = 'http://www.w3.org/2000/svg';
const court = document.getElementById('court');

// Court image geometry (rotated photo is 303 x 542, net across the middle)
const W = 303, H = 542, NET = 271, XC = 151.5;
const COL_X = [76, 227];
const ROWS = [
  { name: 'Front court', y0: 271, y1: 333, note: 'Close to the net. Stay low, reach early, and keep the shuttle tight.' },
  { name: 'Mid court', y0: 333, y1: 437, note: 'The attacking and defending middle. Fast, flat shots decide rallies here.' },
  { name: 'Rear court', y0: 437, y1: 542, note: 'Far from the net. Time to load up for power, or reset with height.' }
];
const SIDES = ['left', 'right'];

// ty = where the shot lands on the opponent's half, cross = lands on the opposite side,
// h = peak height (shuttle grows), color = path color
const SHOTS = [
  [
    { name: 'Net shot', ty: 330, cross: false, h: 6, text: 'A gentle tap that just clears the tape and drops straight down on the other side.', when: 'you are close to the net and want to make the opponent bend low and lift.' },
    { name: 'Cross lift', ty: 70, cross: true, h: 22, text: 'A high, deep shot from the front that travels diagonally to the far back corner.', when: 'you are stretched at the net and need time to get back to the middle.' },
    { name: 'Net kill', ty: 240, cross: false, h: 4, color: 'smash', text: 'A quick downward flick on a shuttle that floats above the tape.', when: 'the opponent\'s net shot or lift comes up loose and you can hit it above the net.' }
  ],
  [
    { name: 'Drive', ty: 130, cross: true, h: 5, text: 'A flat, fast shot across the court at about shoulder height.', when: 'both of you are close together in a fast exchange, or in doubles when the shuttle is between two players.' },
    { name: 'Drop', ty: 320, cross: false, h: 14, text: 'A soft shot from the middle that falls just over the net.', when: 'the opponent is deep in their back court and cannot rush forward in time.' },
    { name: 'Push', ty: 90, cross: false, h: 6, text: 'A short, flat shove past the opponent toward their back corner.', when: 'the shuttle is at the net or mid court and your opponent has moved up to cover the front.' }
  ],
  [
    { name: 'Clear', ty: 50, cross: false, h: 28, text: 'A high shot that lands right near the opponent\'s back line.', when: 'you are under pressure and need a moment to recover, or want to push the opponent to the rear.' },
    { name: 'Smash', ty: 230, cross: true, h: 8, color: 'smash', text: 'A hard, steep shot hit down at full power with the whole body behind it.', when: 'the shuttle is high and you are balanced behind it, so the point can end quickly.' },
    { name: 'Drop shot', ty: 320, cross: true, h: 16, text: 'A slow, slicing shot from the back that arrives just over the net.', when: 'you want to change the pace and pull a tired opponent forward.' }
  ]
];

// Clickable zones laid over the court picture
const zones = [];
ROWS.forEach((row, r) => SIDES.forEach((side, c) => {
  const z = document.createElement('button');
  z.type = 'button';
  z.className = 'zone';
  z.setAttribute('aria-label', `${row.name}, ${side} side`);
  z.style.cssText = `left:${c * 50}%;top:${row.y0 / H * 100}%;width:50%;height:${(row.y1 - row.y0) / H * 100}%`;
  z.dataset.r = r; z.dataset.c = c;
  z.addEventListener('click', () => onZone(r, c));
  court.appendChild(z);
  zones.push(z);
}));

// Explore mode
let mode = 'explore', current = null;
const shotsBox = document.getElementById('shots');
const shotText = document.getElementById('shot-text');

function onZone(r, c) {
  if (mode === 'drill') return drillClick(r, c);
  current = [r, c];
  zones.forEach(z => z.classList.toggle('active', +z.dataset.r === r && +z.dataset.c === c));
  document.getElementById('zone-title').textContent = `${ROWS[r].name}, ${SIDES[c]} side`;
  document.getElementById('zone-text').textContent = ROWS[r].note;
  shotsBox.innerHTML = '';
  SHOTS[r].forEach((s, i) => {
    const b = document.createElement('button');
    b.textContent = s.name;
    b.style.borderLeftColor = s.color === 'smash' ? 'var(--smash)' : 'var(--feather)';
    b.addEventListener('click', () => pickShot(r, c, i));
    shotsBox.appendChild(b);
  });
  pickShot(r, c, 0);
}
function pickShot(r, c, i) {
  [...shotsBox.children].forEach((b, j) => b.classList.toggle('on', i === j));
  shotText.textContent = `${SHOTS[r][i].text} Use it when ${SHOTS[r][i].when}`;
}

// Tabs
const VIEWS = ['explore', 'drill', 'quiz', 'plan'];
document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
  mode = b.dataset.mode;
  document.querySelectorAll('.tabs button').forEach(t => t.setAttribute('aria-selected', t === b));
  VIEWS.forEach(v => document.getElementById(v).hidden = v !== mode);
  zones.forEach(z => z.classList.remove('active', 'target'));
  stopDrill();
}));

// Footwork drill
let score = 0, timeLeft = 30, target = null, timer = null, missTimer = null;
let best = 0;
try { best = +localStorage.getItem('courtsense-best') || 0; } catch (e) {}
const $ = id => document.getElementById(id);
$('best').textContent = best;

function nextTarget() {
  zones.forEach(z => z.classList.remove('target'));
  let i;
  do { i = Math.floor(Math.random() * zones.length); } while (i === target);
  target = i;
  zones[i].classList.add('target');
  clearTimeout(missTimer);
  missTimer = setTimeout(() => { $('drill-msg').textContent = 'Too slow. Keep moving.'; nextTarget(); }, 1600);
}
function drillClick(r, c) {
  if (target === null) return;
  if (zones[target] === zones.find(z => +z.dataset.r === r && +z.dataset.c === c)) {
    score++; $('score').textContent = score; $('drill-msg').textContent = '';
    nextTarget();
  } else {
    $('drill-msg').textContent = 'Wrong zone. Read the shuttle, then move.';
  }
}
function stopDrill() {
  clearInterval(timer); clearTimeout(missTimer);
  target = null; $('start').disabled = false;
  zones.forEach(z => z.classList.remove('target'));
}
$('start').addEventListener('click', () => {
  score = 0; timeLeft = 30;
  $('score').textContent = 0; $('time').textContent = 30; $('drill-msg').textContent = '';
  $('start').disabled = true;
  nextTarget();
  timer = setInterval(() => {
    timeLeft--; $('time').textContent = timeLeft;
    if (timeLeft <= 0) {
      stopDrill();
      if (score > best) {
        best = score; $('best').textContent = best;
        try { localStorage.setItem('courtsense-best', best); } catch (e) {}
        $('drill-msg').textContent = `New best: ${score}. Run it again.`;
      } else {
        $('drill-msg').textContent = `Time. You scored ${score}. Beat your best of ${best}.`;
      }
    }
  }, 1000);
});

// Players (Wikipedia REST API)
const PLAYERS = [
  ['Viktor Axelsen', 'Viktor_Axelsen'],
  ['Carolina Marín', 'Carolina_Marín'],
  ['Lee Chong Wei', 'Lee_Chong_Wei'],
  ['Tai Tzu-ying', 'Tai_Tzu-ying'],
  ['Kento Momota', 'Kento_Momota'],
  ['P. V. Sindhu', 'P._V._Sindhu']
];
const list = $('player-list'), card = $('player-card');
PLAYERS.forEach(([label, title]) => {
  const b = document.createElement('button');
  b.textContent = label;
  b.addEventListener('click', () => loadPlayer(b, label, title));
  list.appendChild(b);
});
async function loadPlayer(btn, label, title) {
  [...list.children].forEach(x => x.classList.toggle('on', x === btn));
  card.innerHTML = `<p>Loading ${label}...</p>`;
  try {
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`);
    if (!res.ok) throw new Error(res.status);
    const d = await res.json();
    card.innerHTML = '';
    if (d.thumbnail) {
      const img = document.createElement('img');
      img.src = d.thumbnail.source; img.alt = `Photo of ${d.title}`;
      card.appendChild(img);
    }
    const box = document.createElement('div');
    const h = document.createElement('h3'); h.textContent = d.title;
    const p = document.createElement('p'); p.textContent = d.extract;
    const a = document.createElement('a'); a.href = d.content_urls.desktop.page; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Read more on Wikipedia';
    box.append(h, p, a); card.appendChild(box);
  } catch (e) {
    card.innerHTML = '<p>Could not load this player. Check your connection and try again.</p>';
  }
}

// Name the shot quiz
const ALL = SHOTS.flatMap((row, r) => row.map(s => ({ ...s, zone: ROWS[r].name.toLowerCase() })));
const NAMES = [...new Set(ALL.map(s => s.name))];
let qScore = 0, qStreak = 0, qAnswer = null;
function nextQuestion() {
  const s = ALL[Math.floor(Math.random() * ALL.length)];
  qAnswer = s.name;
  $('quiz-q').textContent = `You are in the ${s.zone}. ${s.text}`;
  const opts = [s.name, ...NAMES.filter(n => n !== s.name).sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5);
  const box = $('quiz-opts'); box.innerHTML = '';
  opts.forEach(n => {
    const b = document.createElement('button'); b.textContent = n;
    b.addEventListener('click', () => {
      const ok = n === qAnswer;
      qStreak = ok ? qStreak + 1 : 0; if (ok) qScore++;
      $('q-score').textContent = qScore; $('q-streak').textContent = qStreak;
      $('quiz-msg').textContent = ok ? 'Correct.' : `Not quite. It was ${qAnswer}.`;
      [...box.children].forEach(x => { x.disabled = true; if (x.textContent === qAnswer) x.classList.add('on'); });
      $('quiz-next').textContent = 'Next question';
    });
    box.appendChild(b);
  });
  $('quiz-msg').textContent = '';
}
$('quiz-next').addEventListener('click', nextQuestion);

// Session planner
const planBox = $('plan-shots');
NAMES.forEach(n => {
  const l = document.createElement('label'); l.className = 'chip';
  const i = document.createElement('input'); i.type = 'checkbox'; i.value = n;
  l.append(i, ' ' + n); planBox.appendChild(l);
});
let planTimer = null;
$('plan-go').addEventListener('click', () => {
  clearInterval(planTimer);
  const picked = [...planBox.querySelectorAll('input:checked')].map(i => i.value);
  const out = $('plan-now');
  if (!picked.length) { out.textContent = 'Pick at least one shot to practice.'; return; }
  const total = Math.min(60, Math.max(3, +$('plan-mins').value || 10)) * 60;
  const per = Math.floor(total / picked.length);
  let i = 0, left = per;
  const show = () => {
    const s = ALL.find(x => x.name === picked[i]);
    out.innerHTML = '';
    const h = document.createElement('h3'); h.textContent = `${s.name}: ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    const p = document.createElement('p'); p.textContent = `Block ${i + 1} of ${picked.length}. ${s.text}`;
    out.append(h, p);
  };
  show();
  planTimer = setInterval(() => {
    if (--left <= 0) {
      if (++i >= picked.length) { clearInterval(planTimer); out.textContent = 'Session complete. Stretch and drink some water.'; return; }
      left = per;
    }
    show();
  }, 1000);
});

// Player comparison
['cmp-a', 'cmp-b'].forEach((id, k) => PLAYERS.forEach(([label, title], j) => {
  $(id).add(new Option(label, title, false, j === k));
}));
$('cmp-go').addEventListener('click', async () => {
  const out = $('cmp-out'); out.textContent = 'Loading...';
  try {
    const data = await Promise.all([$('cmp-a').value, $('cmp-b').value].map(t =>
      fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(t)}`).then(r => { if (!r.ok) throw new Error(); return r.json(); })));
    out.innerHTML = '';
    data.forEach(d => {
      const c = document.createElement('div'); c.className = 'cmp-card';
      const h = document.createElement('h4'); h.textContent = d.title;
      const sub = document.createElement('p'); sub.className = 'sub'; sub.textContent = d.description || '';
      const p = document.createElement('p'); p.textContent = d.extract.split('. ').slice(0, 2).join('. ') + '.';
      if (d.thumbnail) { const i = document.createElement('img'); i.src = d.thumbnail.source; i.alt = `Photo of ${d.title}`; c.append(i); }
      c.append(h, sub, p); out.appendChild(c);
    });
  } catch (e) { out.textContent = 'Could not load the comparison. Try again.'; }
});
