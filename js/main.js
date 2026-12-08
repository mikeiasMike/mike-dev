/* Mike. Portfólio. Interações principais. */

// WhatsApp com DDI + DDD, só dígitos.
const WHATSAPP = '5598985008577';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

function waLink(text) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
}

// Analytics sem cookies (Umami): só contagem de eventos, nunca dados pessoais.
function track(name, data) {
  try { window.umami && window.umami.track(name, data); } catch {}
}

/* ---------------------------------------------------------------
   Comportamento (alimenta o raio-X, fica só na memória da aba)
   --------------------------------------------------------------- */
const Behavior = window.Behavior = { arrivedAt: Date.now(), clicks: 0, mouseDist: 0, maxScroll: 0 };
{
  let lx = null, ly = null;
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    if (lx !== null) Behavior.mouseDist += Math.hypot(e.clientX - lx, e.clientY - ly);
    lx = e.clientX; ly = e.clientY;
  }, { passive: true });
  addEventListener('click', () => Behavior.clicks++, { capture: true, passive: true });
  // amostra da rolagem num loop leve, sem listener de scroll
  (function sample() {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (max > 0) Behavior.maxScroll = Math.max(Behavior.maxScroll, Math.min(1, scrollY / max));
    setTimeout(sample, 400);
  })();
}

/* ---------------------------------------------------------------
   Toasts
   --------------------------------------------------------------- */
function toast(html, ms = 3200) {
  const z = $('#toasts');
  const t = document.createElement('div');
  t.className = 'toast glass';
  t.innerHTML = html;
  z.appendChild(t);
  let timer = setTimeout(close, ms);
  function close() { t.classList.add('out'); setTimeout(() => t.remove(), 260); }
  // pausa com a aba oculta
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTimeout(timer); else timer = setTimeout(close, 1500);
  }, { once: true });
}

/* ---------------------------------------------------------------
   Segredos
   --------------------------------------------------------------- */
const SECRETS = [
  { id: 'lente', name: 'A máquina', hint: 'O que tem por trás do título?', icon: 'ph-circle-half' },
  { id: 'fantasma', name: 'Palavra fantasma', hint: 'Nem toda palavra apagada está morta.', icon: 'ph-ghost' },
  { id: 'conta', name: 'A conta', hint: 'Faça a conta que ninguém faz.', icon: 'ph-calculator' },
  { id: 'raiox', name: 'Raio-X', hint: 'Deixe o site olhar para você.', icon: 'ph-scan' },
  { id: 'console', name: 'Console', hint: 'Desenvolvedores sabem onde procurar.', icon: 'ph-terminal-window' },
  { id: 'maquina', name: 'Modo máquina', hint: 'Insista na marca.', icon: 'ph-blueprint' },
];
const Secrets = window.Secrets = (() => {
  let found = new Set();
  try { found = new Set(JSON.parse(localStorage.getItem('mike.secrets') || '[]')); } catch {}
  const save = () => { try { localStorage.setItem('mike.secrets', JSON.stringify([...found])); } catch {} };

  function render() {
    $('#secretsCount').textContent = found.size;
    $('#secretsList').innerHTML = SECRETS.map(s => {
      const got = found.has(s.id);
      return `<li class="${got ? 'got' : ''}"><i class="ph ${got ? s.icon : 'ph-lock-simple'}" aria-hidden="true"></i>
        <span>${got ? s.name : 'Segredo trancado'}<small>${s.hint}</small></span></li>`;
    }).join('');
    const done = found.size === SECRETS.length;
    $('#secretsDone').hidden = !done;
    $('#secretsWa').href = waLink('Oi Mike! Achei os 6 segredos do seu site.');
    $('#secretsWa').target = '_blank';
  }

  function find(id) {
    if (found.has(id)) return;
    const s = SECRETS.find(x => x.id === id); if (!s) return;
    found.add(id); save(); render();
    const pill = $('#secretsBtn');
    pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
    const all = found.size === SECRETS.length;
    toast(`<i class="ph ${s.icon}" aria-hidden="true"></i><b>${all ? 'Você achou todos.' : 'Segredo encontrado:'}</b> ${all ? '' : s.name} <span>${found.size}/6</span>`);
    track('segredo-encontrado', { id, total: found.size });
    if (all) track('todos-segredos-encontrados');
  }

  return { find, render, count: () => found.size, has: id => found.has(id) };
})();

{
  const btn = $('#secretsBtn'), panel = $('#secretsPanel');
  const set = open => { panel.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
  btn.addEventListener('click', e => { e.stopPropagation(); set(panel.hidden); });
  document.addEventListener('click', e => { if (!panel.hidden && !e.target.closest('#secrets')) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  Secrets.render();
}

// Segredo 5: console
console.log('%cmike.', 'font: 700 42px Geist, system-ui; color: #ffb23f; letter-spacing: -2px');
console.log('%cVocê abriu o console. Bom sinal.\nDigite  segredo()  e aperte Enter.', 'font: 14px Geist Mono, monospace; color: #a9b0ad');
window.segredo = function () {
  Secrets.find('console');
  return 'Achou. Quem abre o console antes de contratar é exatamente o cliente que eu gosto.';
};

/* ---------------------------------------------------------------
   Hero: palavras fantasma
   --------------------------------------------------------------- */
let ghostIndex = 0;
function setGhost(i, user) {
  ghostIndex = i;
  $$('.ghosts').forEach(g => {
    const items = $$('.ghost', g);
    const n = items.length;
    items.forEach((el, k) => {
      const d = (k - i + n) % n;
      el.style.setProperty('--d', d);
      el.classList.toggle('is-on', d === 0);
      el.style.zIndex = String(n - d);
      el.setAttribute('aria-pressed', String(d === 0));
    });
  });
  if (user) Secrets.find('fantasma');
}
setGhost(0);
$$('#heroSurface .ghost').forEach(el => el.addEventListener('click', () => {
  setGhost(+el.dataset.i, true);
  restartCycle();
}));
let cycleTimer = 0;
function restartCycle() {
  clearInterval(cycleTimer);
  if (reduce) return;
  cycleTimer = setInterval(() => { if (!document.hidden) setGhost((ghostIndex + 1) % 4); }, 3200);
}

/* ---------------------------------------------------------------
   Hero: camada da máquina + lente
   --------------------------------------------------------------- */
(function lens() {
  const hero = $('#hero'), surface = $('#heroSurface'), machine = $('#heroMachine'), lensEl = $('#lens');

  // clona a superfície para a máquina ficar alinhada pixel a pixel
  const clone = surface.firstElementChild.cloneNode(true);
  clone.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
  clone.querySelectorAll('a, button').forEach(n => { n.setAttribute('tabindex', '-1'); });
  machine.appendChild(clone);

  // anotações técnicas
  const title = $('.hero-title', clone);
  const addAnno = (el, text, css) => {
    const a = document.createElement('span'); a.className = 'anno'; a.textContent = text; Object.assign(a.style, css); el.style.position = 'relative'; el.appendChild(a);
  };
  addAnno($('.ht-line', clone), 'h1  Geist 660  tracking -0.045em', { left: '0', top: '-1.6rem' });
  addAnno($('.hero-sub', clone), 'p.hero-sub  max 34ch', { left: '0', top: '-1.4rem' });
  addAnno($('.hero-ctas', clone), 'onclick → wa.me/…?text=orçamento', { left: '0', bottom: '-1.6rem' });

  const side = $('.hero-side', clone);
  side.innerHTML = `<pre class="code"><i>// o que roda por baixo de uma empresa rápida</i>
<b>quando</b> pedido.chega(<span>"whatsapp"</span>) {
  cliente = crm.encontrar(pedido.telefone)
  estoque.reservar(pedido.itens)
  erp.lancar(pedido)          <i>// antes: 12 min</i>
  financeiro.gerarBoleto(cliente)
  ia.responder(cliente, <span>"confirmado"</span>)
}

previsao = modelo.prever(vendas, <b>30</b>)
<b>se</b> (previsao > estoque) compras.avisar()</pre>
<p class="found">// você achou a máquina.</p>`;
  $$('.ghost', clone).forEach((g, k) => g.style.setProperty('--d', getComputedStyle($$('#heroSurface .ghost')[k]).getPropertyValue('--d')));

  // física: mola simples
  const S = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
  let rect = hero.getBoundingClientRect();
  let size = lensEl.offsetWidth;
  let inside = false, dragging = false, travel = 0, lastX = null, lastY = null;
  let raf = 0, idle = 0;

  function rest() {
    const w = hero.clientWidth, h = hero.clientHeight;
    if (w > 900) { S.tx = w * 0.74; S.ty = h * 0.48; }
    else {
      // no celular a lente descansa sobre o título, mostrando a máquina logo de cara
      const t = $('#heroSurface .ht-line').getBoundingClientRect(), hr = hero.getBoundingClientRect();
      S.tx = Math.min(w - 90, t.left - hr.left + t.width * 0.78); S.ty = t.top - hr.top + t.height * 0.9;
    }
  }
  function measure() { rect = hero.getBoundingClientRect(); size = lensEl.offsetWidth; }
  rest(); S.x = S.tx; S.y = S.ty;

  function apply() {
    const r = size / 2;
    lensEl.style.transform = `translate3d(${S.x - r}px, ${S.y - r}px, 0)`;
    machine.style.clipPath = `circle(${r - 2}px at ${S.x}px ${S.y}px)`;
  }

  function tick() {
    const k = 0.14, damp = 0.72;
    S.vx = (S.vx + (S.tx - S.x) * k) * damp;
    S.vy = (S.vy + (S.ty - S.y) * k) * damp;
    S.x += S.vx; S.y += S.vy;
    apply();
    const moving = Math.abs(S.vx) + Math.abs(S.vy) + Math.abs(S.tx - S.x) + Math.abs(S.ty - S.y) > 0.2;
    if (moving) raf = requestAnimationFrame(tick); else raf = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  function target(clientX, clientY) {
    rect = hero.getBoundingClientRect();
    const x = clientX - rect.left, y = clientY - rect.top;
    if (lastX !== null) travel += Math.hypot(x - lastX, y - lastY);
    lastX = x; lastY = y;
    S.tx = x; S.ty = y;
    if (travel > 900) Secrets.find('lente');
    if (travel > 40) lensEl.classList.add('used');
    if (reduce) { S.x = x; S.y = y; apply(); } else kick();
  }

  if (finePointer) {
    hero.addEventListener('pointerenter', () => { inside = true; measure(); });
    hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') target(e.clientX, e.clientY); });
    hero.addEventListener('pointerleave', () => {
      inside = false; lastX = null;
      clearTimeout(idle); idle = setTimeout(() => { if (!inside) { rest(); reduce ? (S.x = S.tx, S.y = S.ty, apply()) : kick(); } }, 900);
    });
  }
  // toque: arrastar a lente
  lensEl.style.pointerEvents = finePointer ? 'none' : 'auto';
  lensEl.style.touchAction = 'none';
  $('.lens-hint', lensEl).textContent = finePointer ? 'passe o cursor' : 'arraste a lente';
  lensEl.addEventListener('pointerdown', e => {
    if (finePointer) return;
    dragging = true; measure(); lensEl.setPointerCapture(e.pointerId); lastX = null;
  });
  lensEl.addEventListener('pointermove', e => { if (dragging) target(e.clientX, e.clientY); });
  const end = () => { dragging = false; };
  lensEl.addEventListener('pointerup', end); lensEl.addEventListener('pointercancel', end);

  addEventListener('resize', () => { measure(); if (!inside) { rest(); S.x = S.tx; S.y = S.ty; } apply(); });
  apply();
})();

/* ---------------------------------------------------------------
   Calculadora
   --------------------------------------------------------------- */
(function calc() {
  const p = $('#cPeople'), h = $('#cHours'), c = $('#cCost');
  const oP = $('#oPeople'), oH = $('#oHours'), oC = $('#oCost');
  const rM = $('#rMoney'), rH = $('#rHours');
  const fmt = n => Math.round(n).toLocaleString('pt-BR');
  let shown = 0, anim = 0, touched = 0;

  function fill(el) { el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); }
  function tween(to) {
    cancelAnimationFrame(anim);
    if (reduce) { shown = to; rM.textContent = fmt(to); return; }
    const from = shown, t0 = performance.now(), dur = 450;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      shown = from + (to - from) * e; rM.textContent = fmt(shown);
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function update(user) {
    [p, h, c].forEach(fill);
    oP.textContent = p.value; oH.textContent = h.value; oC.textContent = c.value;
    const hours = p.value * h.value * 52;
    rH.textContent = fmt(hours);
    tween(hours * c.value);
    if (user && ++touched >= 3) Secrets.find('conta');
  }
  [p, h, c].forEach(el => el.addEventListener('input', () => update(true)));
  shown = 3 * 6 * 52 * 45; update(false);
})();

/* ---------------------------------------------------------------
   Serviços: toque abre a camada de baixo
   --------------------------------------------------------------- */
$$('.serv').forEach(s => s.addEventListener('click', () => {
  if (finePointer) return;
  $$('.serv.open').forEach(o => o !== s && o.classList.remove('open'));
  s.classList.toggle('open');
}));

/* ---------------------------------------------------------------
   Raio-X
   --------------------------------------------------------------- */
$('#xrayStart').addEventListener('click', async () => {
  const b = $('#xrayStart');
  b.disabled = true;
  track('raio-x-iniciado');
  await window.XRay.run(() => Secrets.find('raiox'));
  b.disabled = false;
  b.innerHTML = '<i class="ph ph-arrow-clockwise" aria-hidden="true"></i> Rodar de novo';
  $('#xrayClear').hidden = false;
});
$('#xrayClear').addEventListener('click', () => { window.XRay.clear(); $('#xrayClear').hidden = true; });

/* ---------------------------------------------------------------
   Modo máquina: clicar 5x na marca
   --------------------------------------------------------------- */
(function machineMode() {
  let hits = 0, timer = 0, on = false;
  $('#logo').addEventListener('click', () => {
    hits++; clearTimeout(timer); timer = setTimeout(() => { hits = 0; }, 1400);
    if (hits === 1 && !on) { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }
    if (hits >= 5) {
      hits = 0; on = !on;
      document.documentElement.classList.toggle('machine-mode', on);
      window.Field && window.Field.setMode(on);
      const seen = Secrets.has('maquina');
      if (on) Secrets.find('maquina');
      if (on && seen) toast('<i class="ph ph-blueprint" aria-hidden="true"></i><b>Modo máquina.</b> <span>5 cliques para sair</span>', 2600);
    }
  });
})();

/* ---------------------------------------------------------------
   Orçamento → WhatsApp
   --------------------------------------------------------------- */
(function quote() {
  const form = $('#quoteForm');
  const name = $('#fName'), msg = $('#fMsg');
  const kindOf = () => ($('input[name="kind"]:checked') || {}).value || 'projeto';
  const setKind = (k) => {
    const r = $(`input[name="kind"][value="${k}"]`); if (r) r.checked = true;
    $$('[data-only]', form).forEach(el => { el.hidden = el.dataset.only !== k; });
    $('#fMsgLabel').textContent = k === 'vaga' ? 'Conte sobre a vaga' : 'Conte o problema';
    $('#fMsgHelp').textContent = k === 'vaga'
      ? 'Ex.: "Vaga de AI Engineer, híbrido em São Paulo, time de dados."'
      : 'Ex.: "Perdemos 2 horas por dia lançando pedidos no sistema."';
    err('#eNeed', false);
  };
  $$('input[name="kind"]').forEach(i => i.addEventListener('change', () => setKind(i.value)));

  // CTAs que chegam com contexto preenchem a mensagem
  $$('[data-prefill]').forEach(a => a.addEventListener('click', () => {
    const kind = a.dataset.prefill;
    if (kind === 'vaga' || kind === 'projeto') { setKind(kind); return; }
    setKind('projeto');
    if (kind === 'calc') {
      const m = $('#rMoney').textContent, hr = $('#rHours').textContent;
      if (!msg.value) msg.value = `Fiz a conta no seu site: uma tarefa manual custa R$ ${m} por ano (${hr} horas). Quero automatizar.`;
      const box = $('input[value="Automação"]'); if (box) box.checked = true;
    }
    if (kind === 'seguranca') {
      if (!msg.value) msg.value = 'Fiz o raio-X no seu site e fiquei curioso sobre a segurança dos sistemas da minha empresa.';
      const box = $('input[value="Segurança"]'); if (box) box.checked = true;
    }
  }));

  function err(id, show, field) {
    $(id).hidden = !show;
    if (field) field.setAttribute('aria-invalid', show ? 'true' : 'false');
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const kind = kindOf();
    const needs = $$('input[name="need"]:checked').map(i => i.value);
    const okName = name.value.trim().length > 1;
    const okNeed = kind === 'vaga' || needs.length > 0;
    err('#eName', !okName, name);
    err('#eNeed', !okNeed);
    if (!okName) { name.focus(); return; }
    if (!okNeed) { $('#needChips input').focus(); return; }

    const company = $('#fCompany').value.trim();
    const when = ($('input[name="when"]:checked') || {}).value || '';
    const lines = [
      `Oi Mike! Sou ${name.value.trim()}${company ? `, da ${company}` : ''}.`,
      kind === 'vaga' ? 'Vi seu portfólio e quero conversar sobre uma vaga no meu time.' : `Tenho um projeto. Preciso de: ${needs.join(', ')}.`,
      kind === 'projeto' && when && `Prazo: ${when}.`,
      msg.value.trim() && `\n${msg.value.trim()}`,
      Secrets.count() ? `\n(achei ${Secrets.count()}/6 segredos no seu site)` : '',
    ].filter(Boolean);
    track(kind === 'vaga' ? 'contato-vaga-enviado' : 'orcamento-enviado', { needs: needs.join(','), when });
    window.open(waLink(lines.join('\n')), '_blank', 'noopener');
  });
  name.addEventListener('input', () => { if (name.value.trim().length > 1) err('#eName', false, name); });
  $$('input[name="need"]').forEach(i => i.addEventListener('change', () => err('#eNeed', false)));

  $$('[data-wa]').forEach(a => {
    a.href = waLink('Oi Mike! Vim pelo seu site.'); a.target = '_blank'; a.rel = 'noopener';
    a.addEventListener('click', () => track('whatsapp-rodape'));
  });
})();

$$('a[href="#contato"]').forEach(a => a.addEventListener('click', () => track('cta-contato', { origem: a.closest('section,header')?.id || 'desconhecida' })));

/* ---------------------------------------------------------------
   Marquee (duplica a trilha para loop contínuo)
   --------------------------------------------------------------- */
{
  const track = $('.marquee-track');
  if (track && !reduce) track.innerHTML += track.innerHTML.replace(/alt="[^"]*"/g, 'alt="" aria-hidden="true"');
}

/* ---------------------------------------------------------------
   Revelação por rolagem + entrada do hero
   --------------------------------------------------------------- */
{
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      const sibs = $$('.reveal', el.parentElement);
      el.style.transitionDelay = (Math.max(0, sibs.indexOf(el)) * 70) + 'ms';
      el.classList.add('in');
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  $$('.reveal').forEach(el => io.observe(el));

  const go = () => { document.body.classList.add('loaded'); restartCycle(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => requestAnimationFrame(go)); else go();
  setTimeout(go, 1200);
}
