/* Raio-X do navegador.
   Lê apenas o que qualquer site pode ler sem pedir permissão.
   Nada é enviado nem salvo: os dados existem só nesta aba. */
(function () {
  const $ = s => document.querySelector(s);

  function browserInfo() {
    const ua = navigator.userAgent;
    let name = 'Desconhecido', ver = '';
    const m = (re) => (ua.match(re) || [])[1];
    if (/Edg\//.test(ua)) { name = 'Edge'; ver = m(/Edg\/([\d]+)/); }
    else if (/OPR\//.test(ua)) { name = 'Opera'; ver = m(/OPR\/([\d]+)/); }
    else if (/Firefox\//.test(ua)) { name = 'Firefox'; ver = m(/Firefox\/([\d]+)/); }
    else if (/Chrome\//.test(ua)) { name = 'Chrome'; ver = m(/Chrome\/([\d]+)/); }
    else if (/Safari\//.test(ua)) { name = 'Safari'; ver = m(/Version\/([\d.]+)/); }
    let os = 'Desconhecido';
    if (/iPhone|iPad|iPod/.test(ua)) os = /iPad/.test(ua) ? 'iPadOS' : 'iOS';
    else if (/Android/.test(ua)) os = 'Android ' + (m(/Android ([\d.]+)/) || '');
    else if (/Mac OS X/.test(ua)) os = navigator.maxTouchPoints > 1 ? 'iPadOS' : 'macOS';
    else if (/Windows/.test(ua)) os = 'Windows';
    else if (/CrOS/.test(ua)) os = 'ChromeOS';
    else if (/Linux/.test(ua)) os = 'Linux';
    return { name, ver, os: os.trim() };
  }

  function gpu() {
    try {
      const c = document.createElement('canvas');
      const g = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (!g) return null;
      const ext = g.getExtension('WEBGL_debug_renderer_info');
      const r = ext ? g.getParameter(ext.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER);
      return String(r).replace(/ANGLE \(|\)$/g, '').replace(/, or similar/, '').slice(0, 80);
    } catch { return null; }
  }

  function canvasPrint() {
    try {
      const c = document.createElement('canvas'); c.width = 240; c.height = 60;
      const x = c.getContext('2d');
      x.textBaseline = 'top'; x.font = '16px Arial'; x.fillStyle = '#f60'; x.fillRect(100, 1, 62, 20);
      x.fillStyle = '#069'; x.fillText('mike.raio-x ✓ 2026', 2, 15);
      x.fillStyle = 'rgba(102,204,0,.7)'; x.fillText('mike.raio-x ✓ 2026', 4, 17);
      return c.toDataURL();
    } catch { return ''; }
  }

  async function sha(str) {
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    } catch {
      let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
      return (h >>> 0).toString(16).padStart(8, '0').repeat(4);
    }
  }

  function tzPlace(tz) {
    const city = (tz.split('/').pop() || '').replace(/_/g, ' ');
    return city;
  }

  function fmtDur(ms) {
    const s = Math.round(ms / 1000);
    if (s < 60) return s + ' s';
    return Math.floor(s / 60) + ' min ' + (s % 60) + ' s';
  }

  async function collect() {
    const B = window.Behavior || {};
    const b = browserInfo();
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const now = new Date();
    const arrived = B.arrivedAt ? new Date(B.arrivedAt) : now;
    const hh = d => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    const rows = [];
    const add = (k, v, hot) => rows.push({ k, v, hot });
    const group = (k) => rows.push({ k, group: true });

    group('// quem é você');
    add('Sistema', b.os);
    add('Navegador', `${b.name} ${b.ver || ''}`.trim());
    add('Idiomas', (navigator.languages || [navigator.language]).join(', '));
    add('Fuso horário', tz || 'não informado');
    if (tz) add('Onde você está', `perto de ${tzPlace(tz)}, pelo fuso`, true);
    add('Chegou às', `${hh(arrived)} (agora são ${hh(now)})`);
    add('Veio de', document.referrer ? new URL(document.referrer).hostname : 'acesso direto ou link privado');

    group('// seu aparelho');
    add('Tela', `${screen.width} x ${screen.height}, densidade ${devicePixelRatio}x`);
    add('Janela', `${innerWidth} x ${innerHeight}`);
    if (navigator.hardwareConcurrency) add('Processador', `${navigator.hardwareConcurrency} núcleos`);
    if (navigator.deviceMemory) add('Memória', `pelo menos ${navigator.deviceMemory} GB`);
    const g = gpu(); if (g) add('Placa de vídeo', g, true);
    add('Tela de toque', navigator.maxTouchPoints > 0 ? `sim, ${navigator.maxTouchPoints} pontos` : 'não');
    try {
      if (navigator.getBattery) {
        const bat = await navigator.getBattery();
        add('Bateria', `${Math.round(bat.level * 100)}%${bat.charging ? ', carregando' : ', descarregando'}`, true);
      }
    } catch {}
    const cn = navigator.connection;
    if (cn && cn.effectiveType) add('Conexão', `${cn.effectiveType.toUpperCase()}${cn.downlink ? `, ~${cn.downlink} Mbps` : ''}${cn.saveData ? ', economia de dados' : ''}`);

    group('// suas preferências');
    add('Tema do sistema', matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro');
    add('Reduzir movimento', matchMedia('(prefers-reduced-motion: reduce)').matches ? 'ativado' : 'desativado');
    add('Cookies', navigator.cookieEnabled ? 'aceitos' : 'bloqueados');
    add('Do Not Track', navigator.doNotTrack === '1' ? 'ligado (quase nenhum site respeita)' : 'desligado');

    group('// o que você fez aqui');
    add('Tempo nesta página', fmtDur(performance.now()));
    add('Quanto rolou', `${Math.round((B.maxScroll || 0) * 100)}% da página`);
    add('Cliques', String(B.clicks || 0));
    const meters = ((B.mouseDist || 0) * 0.000264).toFixed(2);
    add('Mouse percorreu', B.mouseDist ? `${meters} metros` : 'nada, você está no toque', !!B.mouseDist);
    add('Segredos achados', `${(window.Secrets && window.Secrets.count()) || 0} de 6`);

    group('// sua impressão digital');
    const fpSrc = [navigator.userAgent, navigator.language, tz, screen.width, screen.height, screen.colorDepth,
      devicePixelRatio, navigator.hardwareConcurrency, navigator.deviceMemory, g, canvasPrint()].join('|');
    const hash = await sha(fpSrc);
    add('ID do aparelho', hash.slice(0, 16).toUpperCase(), true);
    add('Precisou de cookie?', 'não. Esse ID se repete toda vez que você voltar', true);

    return rows;
  }

  const chars = '01ABCDEF#%&*<>/\\';
  function scramble(el, text, dur = 520) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = text; return; }
    const start = performance.now();
    function step(now) {
      const p = Math.min(1, (now - start) / dur);
      const n = Math.floor(text.length * p);
      let out = text.slice(0, n);
      for (let i = n; i < text.length; i++) out += text[i] === ' ' ? ' ' : chars[(Math.random() * chars.length) | 0];
      el.textContent = out;
      if (p < 1) requestAnimationFrame(step); else el.textContent = text;
    }
    requestAnimationFrame(step);
  }

  let running = false;
  async function run(onDone) {
    if (running) return; running = true;
    const list = $('#xrayList'), status = $('#xrayStatus');
    $('#xrayEmpty').hidden = true;
    $('#xrayVerdict').hidden = true;
    list.innerHTML = '';
    status.textContent = 'lendo...'; status.className = 'xp-status run';
    const t = performance.now();
    const rows = await collect();
    const elapsed = Math.max(1, Math.round(performance.now() - t));
    const body = $('#xrayBody');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let count = 0;
    for (const r of rows) {
      const row = document.createElement('div');
      row.className = 'xp-row' + (r.group ? ' group' : '');
      const dt = document.createElement('dt'); dt.textContent = r.k; row.appendChild(dt);
      if (!r.group) {
        const dd = document.createElement('dd');
        const span = document.createElement('span'); if (r.hot) span.className = 'hot';
        dd.appendChild(span); row.appendChild(dd);
        count++;
        list.appendChild(row);
        requestAnimationFrame(() => row.classList.add('in'));
        scramble(span, r.v);
      } else {
        list.appendChild(row);
        requestAnimationFrame(() => row.classList.add('in'));
      }
      body.scrollTop = body.scrollHeight;
      await new Promise(res => setTimeout(res, reduce ? 0 : (r.group ? 180 : 110)));
    }
    status.textContent = `${count} itens, ${elapsed} ms`; status.className = 'xp-status done';
    $('#xrayVerdictText').textContent =
      `Seu navegador entregou ${count} informações sobre você em ${elapsed} milissegundos, sem pedir nenhuma permissão. ` +
      `Aqui nada saiu da sua tela. Em muitos sites, sai. Agora imagine o que o sistema da sua empresa está deixando à mostra.`;
    $('#xrayVerdict').hidden = false;
    running = false;
    onDone && onDone(count);
  }

  function clear() {
    $('#xrayList').innerHTML = '';
    $('#xrayEmpty').hidden = false;
    $('#xrayVerdict').hidden = true;
    const s = $('#xrayStatus'); s.textContent = 'apagado. nada ficou guardado'; s.className = 'xp-status';
  }

  window.XRay = { run, clear };
})();
