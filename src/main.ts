import './style.css';
import { BODY_SVG } from './body';

type Lang = 'en' | 'ar';
type Pair = { en: string; ar: string };
type Item = Pair & { la?: string };
type Region = {
  id: string; status: 'full' | 'stub'; order: number; anatomical_order: number;
  names: { en: string; ar: string; la: string };
  coming_soon?: Pair; draft: Pair;
  summary?: Pair; function?: Pair;
  bones?: Item[]; muscles?: Item[]; nerves?: Item[];
  blood_supply?: Item[]; clinical_notes?: Item[];
  physiotherapy?: Record<string, Pair>;
  exam_question?: { question: Pair; options: Pair[]; answer_index: number; explanation: Pair };
};
type Data = { meta: { draft: Pair; disclaimer: Pair; version: string }; regions: Region[] };

const HOTSPOTS: { id: string; x: number; y: number }[] = [
  { id: 'skull_face', x: 100, y: 50 }, { id: 'neck', x: 100, y: 80 },
  { id: 'shoulder', x: 137, y: 106 }, { id: 'arm', x: 141, y: 142 },
  { id: 'elbow', x: 139, y: 178 }, { id: 'forearm_wrist', x: 134, y: 216 },
  { id: 'hand', x: 132, y: 254 }, { id: 'chest', x: 116, y: 120 },
  { id: 'spine', x: 100, y: 160 }, { id: 'abdomen', x: 112, y: 186 },
  { id: 'pelvis_hip', x: 116, y: 210 }, { id: 'thigh', x: 110, y: 270 },
  { id: 'knee', x: 111, y: 326 }, { id: 'leg', x: 111, y: 376 },
  { id: 'ankle', x: 111, y: 412 }, { id: 'foot', x: 114, y: 436 },
];

const app = document.querySelector<HTMLDivElement>('#app')!;
let data: Data;
let lang: Lang = 'en';
let layer = 'skin';
let openId: string | null = null;
let selId: string | null = 'shoulder';
let installPrompt: any = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  const btn = document.getElementById('installBtn');
  if (btn) btn.style.display = 'inline-flex';
});

const t = (p?: Pair | string) => (!p ? '' : typeof p === 'string' ? p : p[lang] || p.en);
const byAnatomy = () => [...data.regions].sort((a, b) => a.anatomical_order - b.anatomical_order);
const label = (k: string) => k.replace(/_/g, ' ');

function credit() {
  return `<div class="credit-line" style="padding:16px 20px 24px">${
    lang === 'ar' ? 'تصميم وتطوير <b>نوفا سند</b>' : 'Designed and developed by <b>Nova Sanad</b>'}</div>`;
}

function shell(inner: string) {
  app.innerHTML = `<div class="app">${inner}${credit()}</div>`;
}

function paintHotspots() {
  const g = document.querySelector('#bodySvg .hotspots');
  if (!g || g.childElementCount) return;
  const ns = 'http://www.w3.org/2000/svg';
  for (const h of HOTSPOTS) {
    const hot = document.createElementNS(ns, 'g');
    hot.setAttribute('class', 'hot');
    hot.dataset.region = h.id;
    const mk = (tag: string, attrs: Record<string, string | number>) => {
      const el = document.createElementNS(ns, tag);
      for (const k in attrs) el.setAttribute(k, String(attrs[k]));
      return el;
    };
    hot.append(
      mk('circle', { class: 'ring', cx: h.x, cy: h.y, r: 4.6 }),
      mk('circle', { class: 'halo', cx: h.x, cy: h.y, r: 4.2 }),
      mk('circle', { class: 'core', cx: h.x, cy: h.y, r: 1.7 }),
      mk('circle', { cx: h.x, cy: h.y, r: 8, fill: 'transparent' }),
    );
    const r = data.regions.find((x) => x.id === h.id);
    if (r) {
      const title = document.createElementNS(ns, 'title');
      title.textContent = `${r.names.en} — ${r.names.ar}`;
      hot.append(title);
    }
    g.append(hot);
  }
}

function home() {
  const modes = [
    { go: 'study', icon: 'body', title: lang === 'ar' ? 'دراسة' : 'Study',
      desc: lang === 'ar' ? 'اتفرّج على الجسم بخمس طبقات: الجلد، العظام، العضلات، الأعصاب، الأوعية.' : 'Explore the body in five layers — skin, bones, muscles, nerves, vessels.' },
    { go: 'camera', icon: 'camera', title: lang === 'ar' ? 'الكاميرا' : 'Camera',
      desc: lang === 'ar' ? 'حطّ رسم تشريحي على اللي الكاميرا شايفاه.' : 'Overlay hand, face, pose or skull anatomy on what the camera sees.' },
    { go: 'quiz', icon: 'quiz', title: lang === 'ar' ? 'اختبار' : 'Quiz',
      desc: lang === 'ar' ? 'عشر أسئلة، تصحيح فوري، ومراجعة للأخطاء.' : 'Ten questions, instant feedback, and a review of what you missed.' },
  ];
  shell(`
  <div class="home">
    <div class="home__top">
      <div class="logo"><span class="logo__text">Anatomy <span>Lab</span></span></div>
      <div class="seg"><button class="${lang === 'en' ? 'is-on' : ''}" data-lang="en">EN</button>
        <button class="${lang === 'ar' ? 'is-on' : ''}" data-lang="ar">عربي</button></div>
    </div>
    <div class="home__hero">
      <span class="badge">${lang === 'ar' ? 'مجاني · يشتغل أوفلاين · بدون حساب' : 'Free · Offline · No account'}</span>
      <h1><span class="line">${lang === 'ar' ? 'اتعلّم جسم الإنسان،' : 'Learn the body,'}</span>
      <span class="line grad-text">${lang === 'ar' ? 'منطقة منطقة.' : 'region by region.'}</span></h1>
      <p>${lang === 'ar' ? 'ستاشر منطقة، خمس طبقات، وملاحظات حركة لطلبة العلاج الطبيعي.' : 'Sixteen regions, five layers, and movement notes written for physiotherapy students.'}</p>
    </div>
    <div class="field home-search">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#69787B" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>
      <input id="search" placeholder="${lang === 'ar' ? 'دوّر على منطقة أو عضلة' : 'Search regions, bones, muscles'}">
    </div>
    <div class="modes">
      ${modes.map((m, i) => `
      <button class="mode ${i === 0 ? 'mode--accent' : ''}" data-go="${m.go}">
        ${i === 0 ? '<span class="mode__glow"></span>' : ''}
        <span class="mode__icon">${icon(m.icon)}</span>
        <span class="mode__body"><span class="mode__title">${m.title}</span>
        <span class="mode__desc">${m.desc}</span></span>
      </button>`).join('')}
    </div>
    <div class="home__meta"><span class="meta-pill"><b>16</b> ${lang === 'ar' ? 'منطقة' : 'regions'}</span>
      <i class="meta-sep"></i><span class="meta-pill"><b>5</b> ${lang === 'ar' ? 'طبقات' : 'layers'}</span>
      <i class="meta-sep"></i><span class="meta-pill">${lang === 'ar' ? 'يشتغل أوفلاين' : 'Works offline'}</span>
      <i class="meta-sep"></i><button class="meta-pill" id="credits" style="cursor:pointer">${lang === 'ar' ? 'المصادر' : 'Credits'}</button></div>
    <button class="btn btn--primary btn--block" id="installBtn" style="display:none">${lang === 'ar' ? 'ثبّت التطبيق' : 'Install the app'}</button>
  </div>`);

  app.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((b) =>
    b.onclick = () => setLang(b.dataset.lang as Lang));
  app.querySelectorAll<HTMLButtonElement>('[data-go]').forEach((b) =>
    b.onclick = () => route(b.dataset.go!));
  const ib = app.querySelector<HTMLButtonElement>('#installBtn');
  if (ib) {
    ib.style.display = installPrompt ? 'inline-flex' : 'none';
    ib.onclick = async () => {
      if (!installPrompt) return;
      installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null;
      ib.style.display = 'none';
    };
  }
  app.querySelector('#credits')!.addEventListener('click', () => credits());
  const s = app.querySelector<HTMLInputElement>('#search')!;
  s.oninput = () => {
    const q = s.value.trim().toLowerCase();
    if (!q) return;
    const hit = data.regions.find((r) =>
      r.names.en.toLowerCase().includes(q) || r.names.ar.includes(q) || r.names.la.toLowerCase().includes(q));
    if (hit) open(hit.id);
  };
}

function icon(name: string) {
  const p: Record<string, string> = {
    body: '<circle cx="12" cy="5" r="2.4"/><path d="M12 7.6v7.2M12 9.4 8.2 11M12 9.4l3.8 1.6M12 14.8 9.6 20M12 14.8l2.4 5.2"/>',
    camera: '<path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.2a2 2 0 0 0 1.7-1l.4-.7A1.6 1.6 0 0 1 10.1 3h3.8a1.6 1.6 0 0 1 1.3.7l.4.7a2 2 0 0 0 1.7 1h1.2A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5Z"/><circle cx="12" cy="12" r="3.4"/>',
    quiz: '<path d="M9 9a3 3 0 1 1 4.2 2.7c-.8.4-1.2 1.1-1.2 1.9v.6"/><circle cx="12" cy="17.6" r=".9" fill="currentColor"/><circle cx="12" cy="12" r="9.2"/>',
  };
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p[name]}</svg>`;
}

function isDesktop() { return window.matchMedia('(min-width:1024px)').matches; }

function study() {
  const layers = [
    ['skin', lang === 'ar' ? 'الجلد' : 'Skin'], ['bones', lang === 'ar' ? 'العظام' : 'Bones'],
    ['muscles', lang === 'ar' ? 'العضلات' : 'Muscles'], ['nerves', lang === 'ar' ? 'الأعصاب' : 'Nerves'],
    ['vessels', lang === 'ar' ? 'الأوعية' : 'Vessels'],
  ];
  shell(`
  <div class="screen" style="display:flex">
    <div class="topbar">
      <button class="icon-btn" data-go="home" aria-label="Back">${icon('body')}</button>
      <div class="stack" style="gap:1px"><span class="topbar__title">${lang === 'ar' ? 'دراسة' : 'Study'}</span>
        <span class="topbar__sub">${lang === 'ar' ? 'منظر أمامي · ١٦ منطقة' : 'Front view · 16 regions'}</span></div>
    </div>
    <div class="study-grid">
      <aside class="rail"><div class="rail__h"><span class="t-label" style="color:#7C8B8E">${lang === 'ar' ? 'المناطق' : 'Regions'}</span></div>
        ${byAnatomy().map((r, i) => `<a class="rail-item" data-region="${r.id}"><span class="n">${String(i + 1).padStart(2, '0')}</span>${r.names[lang]}</a>`).join('')}
      </aside>
      <div class="stage-col">
        <div class="study__layers">${layers.map(([k, l]) =>
          `<button class="chip ${k === layer ? 'is-on' : ''}" data-layer="${k}">${l}</button>`).join('')}</div>
        <div class="study__stage"><div class="stage-grid"></div>
          <div class="body-wrap" id="stage3d">${BODY_SVG}</div></div>
      </div>
      <aside class="panel">${(() => {
        const r = selId ? data.regions.find((x) => x.id === selId) : null;
        if (r) return detailMarkup(r);
        return `<div class="sheet"><div class="sheet__head"><div class="detail__names">
          <div class="detail__en">${lang === 'ar' ? 'اختار منطقة' : 'Pick a region'}</div></div></div>
          <div class="detail__body"><p class="t-sm muted">${lang === 'ar'
            ? 'دوس على أي نقطة على الجسم أو من القايمة على الشمال.' : 'Tap a point on the body or choose from the list on the left.'}</p></div></div>`;
      })()}</aside>
    </div>
  </div>`);
  // 3D stage: viewer.ts is ready and tested against the real mesh, but the model is
  // still 79 MB, so Study keeps the vector figure until it is compressed.
  const svg = app.querySelector<SVGElement>('#bodySvg');
  if (svg) { svg.dataset.active = layer; paintHotspots(); }
  app.querySelectorAll<HTMLButtonElement>('[data-layer]').forEach((b) => b.onclick = () => {
    layer = b.dataset.layer!;
    if (svg) svg.dataset.active = layer;
    app.querySelectorAll('[data-layer]').forEach((c) => c.classList.toggle('is-on', (c as HTMLElement).dataset.layer === layer));
  });
  const select = (id: string) => {
    if (isDesktop()) { selId = id; study(); } else { open(id); }
  };
  app.querySelectorAll<HTMLElement>('[data-region]').forEach((el) => el.onclick = () => select(el.dataset.region!));
  app.querySelectorAll<SVGElement>('.hot').forEach((h) => h.addEventListener('click', () => select((h as SVGElement).dataset.region!)));
  bindDetail(app);
  app.querySelectorAll<HTMLElement>('.rail-item').forEach((el) =>
    el.classList.toggle('is-on', el.dataset.region === selId));
  const hot = app.querySelector<SVGElement>(`.hot[data-region="${selId}"]`);
  hot?.classList.add('is-on');
  app.querySelector<HTMLElement>('[data-go="home"]')!.onclick = () => route('home');
}

function detailMarkup(r: Region): string {
  if (r.status === 'stub') {
    return `<div class="sheet">
      <div class="sheet__head">
        <span class="badge">${t(r.draft)}</span>
        <div class="detail__names"><div class="detail__en">${r.names[lang]}</div>
          <div class="detail__la">${r.names.la}</div></div>
      </div>
      <div class="detail__body">
        <div class="note"><span class="ico">+</span><div><b>${t(r.coming_soon)}</b><p>${t(r.draft)}</p></div></div>
      </div></div>`;
  }
  const p = r.physiotherapy!;
  const q = r.exam_question!;
  const list = (title: string, items?: Item[]) => !items?.length ? '' :
    `<div class="acc"><button class="acc__btn">${title}<span class="acc__chev">⌄</span></button>
      <div class="acc__panel"><dl class="kv" style="grid-template-columns:1fr;gap:2px">
      ${items.map((i) => `<dt style="margin-top:8px">${t(i)}</dt>${i.la ? `<dd style="margin:0 0 0 10px"><em>${i.la}</em></dd>` : ''}`).join('')}
      </dl></div></div>`;
  return `<div class="sheet">
    <div class="sheet__handle"><i></i></div>
    <div class="sheet__head">
      <span class="badge">${t(r.draft)}</span>
      <div class="detail__names">
        <div class="detail__en">${r.names[lang]}</div>
        <div class="detail__la">${r.names.la}</div>
        <div class="detail__ar">${lang === 'ar' ? r.names.en : r.names.ar}</div>
      </div>
    </div>
    <div class="detail__body">
      <div class="acc is-open"><button class="acc__btn">${lang === 'ar' ? 'ملخّص' : 'Summary'}<span class="acc__chev">⌄</span></button>
        <div class="acc__panel"><p>${t(r.summary)}</p><p>${t(r.function)}</p></div></div>
      ${list(lang === 'ar' ? 'العظام' : 'Bones', r.bones)}
      ${list(lang === 'ar' ? 'العضلات' : 'Muscles', r.muscles)}
      ${list(lang === 'ar' ? 'الأعصاب' : 'Nerves', r.nerves)}
      ${list(lang === 'ar' ? 'التغذية الدموية' : 'Blood supply', r.blood_supply)}
      ${list(lang === 'ar' ? 'ملاحظات سريرية' : 'Clinical notes', r.clinical_notes)}
      <div class="acc is-open"><button class="acc__btn">${lang === 'ar' ? 'العلاج الطبيعي' : 'Physiotherapy'}<span class="acc__chev">⌄</span></button>
        <div class="acc__panel">${Object.entries(p).map(([k, v]) =>
          `<div class="physio-row"><div class="k">${label(k)}</div><div class="v">${t(v)}</div></div>`).join('')}</div></div>
      <div class="quiz-q"><span class="t-label" style="color:var(--turquoise)">${lang === 'ar' ? 'سؤال امتحان' : 'Exam question'}</span>
        <p class="t-sm" style="margin:8px 0 0">${t(q.question)}</p>
        <div class="quiz-q__reveal"><span class="t-xs muted">${lang === 'ar' ? 'الإجابة مخفية' : 'Answer hidden'}</span>
          <button class="btn btn--ghost" style="min-height:34px;padding:0 12px;font-size:12px" data-reveal>${lang === 'ar' ? 'اعرض' : 'Reveal'}</button></div>
        <p class="quiz-q__answer">${t(q.options[q.answer_index])} — ${t(q.explanation)}</p></div>
    </div></div>`;
}

function bindDetail(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('.acc__btn').forEach((b) =>
    b.onclick = () => b.parentElement!.classList.toggle('is-open'));
  root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((b) => b.onclick = () => {
    const box = b.closest('.quiz-q')!;
    box.classList.toggle('is-open');
    b.textContent = box.classList.contains('is-open')
      ? (lang === 'ar' ? 'اخفي' : 'Hide') : (lang === 'ar' ? 'اعرض' : 'Reveal');
  });
}

function open(id: string) {
  const r = data.regions.find((x) => x.id === id);
  if (!r) return;
  openId = id;
  shell(`<div class="detail-screen" style="position:static;height:auto">
    <div class="topbar" style="position:static">
      <button class="icon-btn" id="back" aria-label="Back">←</button>
      <div class="stack" style="gap:1px"><span class="topbar__title">${r.names[lang]}</span>
        <span class="topbar__sub">${r.names.la}</span></div>
    </div>
    ${detailMarkup(r)}</div>`);
  bindDetail(app);
  app.querySelector('#back')!.addEventListener('click', () => route('study'));
}

type Q = { r: Region; text: Pair; options: Pair[]; answer: number; explain: Pair | null };
type QuizState = { qs: Q[]; i: number; picked: number | null; answers: (number | null)[] };

let quizState: QuizState | null = null;

function buildRound(): Q[] {
  const exam: Q[] = data.regions.filter((r) => r.exam_question).map((r) => {
    const q = r.exam_question!;
    return { r, text: q.question, options: q.options, answer: q.answer_index, explain: q.explanation };
  });
  const identified: Q[] = data.regions
    .filter((r) => !r.exam_question && r.status === 'stub')
    .slice(0, 2)
    .map((r) => {
      const others = data.regions.filter((x) => x.id !== r.id).slice(0, 3);
      const pool = [r, ...others];
      return {
        r,
        text: { en: 'Which region is highlighted on the body?', ar: 'أنهي منطقة مضيئة على الجسم؟' },
        options: pool.map((x) => x.names),
        answer: 0,
        explain: {
          en: `${r.names.en} — ${r.names.la}. Full content for this region is coming.`,
          ar: `${r.names.ar} — ${r.names.la}. المحتوى الكامل للمنطقة دي جاي قريب.`,
        },
      };
    });
  return [...exam, ...identified].slice(0, 10);
}

function startQuiz() {
  quizState = { qs: buildRound(), i: 0, picked: null, answers: [] };
  quizQuestion();
}

function quizQuestion() {
  const st = quizState!;
  const item = st.qs[st.i];
  const pos = HOTSPOTS.find((h) => h.id === item.r.id) ?? { x: 100, y: 200 };
  const body = BODY_SVG.replace(
    '<g class="hotspots"></g>',
    `<g class="hotspots"><ellipse cx="${pos.x}" cy="${pos.y}" rx="26" ry="40" fill="#9BF2A0" opacity=".16"/>
     <ellipse cx="${pos.x}" cy="${pos.y}" rx="20" ry="34" fill="none" stroke="#9BF2A0" stroke-width="1.2" stroke-dasharray="3 2.5" opacity=".9"/></g>`,
  );
  shell(`<div class="quiz">
    <div class="topbar" style="margin:-14px -20px 0;padding:10px 20px">
      <button class="icon-btn" id="quit" aria-label="Close">✕</button>
      <div class="stack" style="gap:1px"><span class="topbar__title">${lang === 'ar' ? 'اختبار' : 'Quiz'}</span>
        <span class="topbar__sub">${st.qs.length} ${lang === 'ar' ? 'أسئلة' : 'questions'}</span></div>
      <div class="grow"></div>
      <span class="badge badge--muted">${st.i + 1} / ${st.qs.length}</span>
    </div>
    <div class="quiz__head">
      <div class="progress grow"><i style="width:${Math.round(((st.i + 1) / st.qs.length) * 100)}%"></i></div>
    </div>
    <div class="quiz__stage"><div class="body-wrap">${body}</div></div>
    <p class="quiz__q">${t(item.text)}</p>
    <div class="opts">
      ${item.options.map((o, oi) => {
        let cls = 'opt';
        if (st.picked !== null) {
          if (oi === item.answer) cls += ' is-correct';
          else if (oi === st.picked) cls += ' is-wrong';
        }
        return `<button class="${cls}" data-pick="${oi}"><span class="opt__k">${String.fromCharCode(65 + oi)}</span>${t(o)}</button>`;
      }).join('')}
    </div>
    ${st.picked !== null && item.explain ? `<div class="note"><span class="ico">i</span><div><b>${t(item.options[item.answer])}</b><p>${t(item.explain)}</p></div></div>` : ''}
    <div class="row" style="gap:10px">
      ${st.picked === null
        ? `<button class="btn grow" id="skip">${lang === 'ar' ? 'تخطّي' : 'Skip'}</button>
           <button class="btn btn--primary grow" id="check" disabled style="opacity:.45">${lang === 'ar' ? 'تحقق' : 'Check answer'}</button>`
        : `<button class="btn btn--primary btn--block" id="next">${st.i + 1 === st.qs.length ? (lang === 'ar' ? 'النتيجة' : 'See result') : (lang === 'ar' ? 'التالي' : 'Next question')}</button>`}
    </div>
  </div>`);

  app.querySelector('#quit')!.addEventListener('click', () => { quizState = null; route('home'); });
  const check = app.querySelector<HTMLButtonElement>('#check');
  app.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach((b) => b.onclick = () => {
    st.picked = Number(b.dataset.pick);
    quizQuestion();
  });
  if (check) check.onclick = () => { if (st.picked === null) st.picked = -1; quizQuestion(); };
  const skip = app.querySelector<HTMLButtonElement>('#skip');
  if (skip) skip.onclick = () => { st.answers.push(null); next(); };
  const nextBtn = app.querySelector<HTMLButtonElement>('#next');
  if (nextBtn) nextBtn.onclick = () => { st.answers.push(st.picked); next(); };
}

function next() {
  const st = quizState!;
  st.picked = null;
  st.i += 1;
  if (st.i >= st.qs.length) quizResult();
  else quizQuestion();
}

function quizResult() {
  const st = quizState!;
  const correct = st.answers.filter((a, i) => a !== null && a === st.qs[i].answer).length;
  const total = st.qs.length;
  const pct = Math.round((correct / total) * 100);
  const dash = 402;
  shell(`<div class="quiz">
    <div class="topbar" style="margin:-14px -20px 0;padding:10px 20px">
      <button class="icon-btn" id="quit">✕</button>
      <div class="stack" style="gap:1px"><span class="topbar__title">${lang === 'ar' ? 'خلصت' : 'Session complete'}</span>
        <span class="topbar__sub">${total} ${lang === 'ar' ? 'أسئلة' : 'questions'}</span></div>
    </div>
    <div class="score-row">
      <div class="score">
        <div class="ring">
          <svg width="150" height="150" viewBox="0 0 150 150">
            <circle cx="75" cy="75" r="64" stroke="#161B1D" stroke-width="10" fill="none"/>
            <circle cx="75" cy="75" r="64" stroke="url(#rg)" stroke-width="10" fill="none" stroke-linecap="round"
              stroke-dasharray="${dash}" stroke-dashoffset="${dash - (dash * pct) / 100}"/>
            <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#2ED9C3"/><stop offset="1" stop-color="#9BF2A0"/></linearGradient></defs>
          </svg>
          <div class="ring__val"><div><b class="grad-text">${correct}</b><span>${lang === 'ar' ? 'من' : 'of'} ${total}</span></div></div>
        </div>
        <div class="stack" style="align-items:center;gap:2px;margin-top:10px">
          <span class="t-h3">${pct >= 80 ? (lang === 'ar' ? 'ممتاز' : 'Strong pass') : pct >= 50 ? (lang === 'ar' ? 'كويس' : 'Pass') : (lang === 'ar' ? 'محتاج مراجعة' : 'Needs review')}</span>
          <span class="t-xs muted">${pct}%</span>
        </div>
      </div>
      <div class="stack gap-4">
        <div class="stat-grid">
          <div class="stat"><b>${correct}</b><span>${lang === 'ar' ? 'صح' : 'Correct'}</span></div>
          <div class="stat"><b>${total - correct}</b><span>${lang === 'ar' ? 'غلط' : 'Missed'}</span></div>
          <div class="stat"><b>${pct}%</b><span>${lang === 'ar' ? 'النسبة' : 'Score'}</span></div>
        </div>
        <div class="stack gap-2"><span class="t-label" style="color:#7C8B8E">${lang === 'ar' ? 'مراجعة' : 'Review'}</span>
          <div class="review">
            ${st.qs.map((item, i) => {
              const ok = st.answers[i] !== null && st.answers[i] === item.answer;
              return `<div class="rev"><span class="rev__ico ${ok ? 'ok' : 'no'}">${ok ? '✓' : '✕'}</span>
                <span class="stack grow" style="gap:0"><span class="rev__t">${item.r.names[lang]}</span>
                <span class="rev__s">${t(item.options[item.answer])}</span></span></div>`;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
    <div class="row" style="gap:10px">
      <button class="btn grow" id="quit2">${lang === 'ar' ? 'رجوع' : 'Done'}</button>
      <button class="btn btn--primary grow" id="again">${lang === 'ar' ? 'جرّب تاني' : 'Retry'}</button>
    </div>
  </div>`);
  app.querySelector('#quit')!.addEventListener('click', () => route('home'));
  app.querySelector('#quit2')!.addEventListener('click', () => route('home'));
  app.querySelector('#again')!.addEventListener('click', () => startQuiz());
}

function camera() {
  shell(`<div class="credits">
    <button class="icon-btn" data-go="home">←</button>
    <h2>${lang === 'ar' ? 'الكاميرا' : 'Camera'}</h2>
    <div class="note"><div><b>${lang === 'ar' ? 'قريبًا' : 'Coming soon'}</b>
      <p>${lang === 'ar' ? 'الرسم الحي على الكاميرا بيتفعّل في التحديث الجاي.' : 'The live camera overlay arrives in the next update.'}</p></div></div>
    <p class="muted">${lang === 'ar' ? 'للمذاكرة فقط. مش للتشخيص أو العلاج.' : 'For study only. Not for diagnosis or treatment.'}</p>
  </div>`);
  app.querySelector<HTMLElement>('[data-go="home"]')!.onclick = () => route('home');
}

function credits() {
  shell(`<div class="credits">
    <div class="topbar" style="margin:-22px -20px 0;padding:10px 20px;border:0">
      <button class="icon-btn" id="back">←</button>
      <div class="stack" style="gap:1px"><span class="topbar__title">${lang === 'ar' ? 'المصادر' : 'Credits'}</span>
        <span class="topbar__sub">Anatomy Lab · v${data.meta.version}</span></div>
    </div>
    <div class="note"><span class="ico">!</span><div>
      <b style="font-size:13.5px">${t(data.meta.disclaimer)}</b>
      <p>${lang === 'ar'
        ? 'التطبيق ده وسيلة مراجعة للطلبة. مابيغنيش عن كتاب ولا أطلس ولا رأي طبيب، وممنوع استخدامه لتقييم مريض أو علاجه.'
        : 'Anatomy Lab is a revision aid for students. It does not replace a textbook, an atlas or a clinician, and it must never be used to assess or treat a patient.'}</p>
    </div></div>
    <div class="card-flat" style="padding:4px 14px">
      <div class="credit-row"><span class="stack grow" style="gap:0">
        <span class="k">${lang === 'ar' ? 'بيانات التشريح' : 'Anatomy data'}</span>
        <span class="v">Z-Anatomy, open-source 3D anatomy, CC BY-SA 4.0</span></span></div>
      <div class="credit-row"><span class="stack grow" style="gap:0">
        <span class="k">${lang === 'ar' ? 'الخطوط' : 'Typefaces'}</span>
        <span class="v">Inter and Cairo, SIL Open Font License 1.1</span></span></div>
      <div class="credit-row"><span class="stack grow" style="gap:0">
        <span class="k">${lang === 'ar' ? 'النسخة' : 'Version'}</span>
        <span class="v">1.0.0 · ${lang === 'ar' ? 'مسودة، في انتظار المراجعة الطبية' : 'Draft, awaiting medical review'}</span></span></div>
      <div class="credit-row"><span class="stack grow" style="gap:0">
        <span class="k">${lang === 'ar' ? 'بدون حساب' : 'No account, no tracking'}</span>
        <span class="v">${lang === 'ar' ? 'كل حاجة على جهازك.' : 'Everything stays on your device.'}</span></span></div>
    </div>
  </div>`);
  app.querySelector('#back')!.addEventListener('click', () => route('home'));
}

function setLang(l: Lang) {
  lang = l;
  document.documentElement.lang = l;
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  route(openId ? 'detail' : 'home');
}

function route(to: string) {
  if (to === 'home') { openId = null; home(); }
  else if (to === 'study') study();
  else if (to === 'quiz') startQuiz();
  else if (to === 'camera') camera();
  else if (to === 'detail' && openId) open(openId);
  else if (to === 'credits') credits();
}

async function boot() {
  data = await fetch('./data/anatomy.json').then((r) => r.json());
  route('home');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
}

boot();
