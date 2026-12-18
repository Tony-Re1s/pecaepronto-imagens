(async () => {
  const FOTOS = {};
  const ITEMS = await new Response(new Blob([Uint8Array.from(atob(window.__PPI), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  const KEY = 'pp_capas_calha_gpt2', TESTE = 0;            // TESTE = 0 faz so uma imagem e para
  const ESPERA_MAX = 8 * 60e3, PAUSA = [25e3, 45e3];
  // relogio num Worker: o Chrome nao desacelera quando a janela fica atras de outra
  let wk = null, wid = 0; const wres = {};
  try { wk = new Worker(URL.createObjectURL(new Blob(['onmessage=e=>setTimeout(()=>postMessage(e.data.id),e.data.ms)'], { type: 'text/javascript' }))); wk.onmessage = (e) => { const f = wres[e.data]; delete wres[e.data]; if (f) f(); }; wk.onerror = () => { wk = null; Object.values(wres).forEach((f) => f()); }; } catch (e) { wk = null; }
  const sleep = (ms) => new Promise((r) => { if (wk) { const id = ++wid; wres[id] = r; wk.postMessage({ id, ms }); } else setTimeout(r, ms); });
  const log = (...a) => console.log('%c[PP]', 'color:#0a7', ...a);
  let barra = document.getElementById('pp-barra');
  if (!barra) { barra = document.createElement('div'); barra.id = 'pp-barra'; barra.style.cssText = 'position:fixed;z-index:99999;left:0;right:0;top:0;padding:6px 12px;font:600 14px system-ui;color:#fff;background:#0a7;text-align:center'; document.body.appendChild(barra); }
  const status = (t, cor) => { barra.textContent = 'Peça & Pronto (refazer 127): ' + t; barra.style.background = cor || '#0a7'; document.title = t; };
  const bip = () => { try { const c = new AudioContext(), o = c.createOscillator(); o.connect(c.destination); o.frequency.value = 880; o.start(); setTimeout(() => { o.stop(); c.close(); }, 900); } catch (e) {} };
  const parar = (motivo) => { status('PAROU na ' + (i + 1) + ' de ' + ITEMS.length + ' - ' + motivo, '#c22'); bip(); setTimeout(bip, 1500); log('PAROU:', motivo); };
  const caixa = () => document.querySelector('#prompt-textarea') || document.querySelector('div[contenteditable="true"]') || document.querySelector('textarea');
  const botaoEnviar = () => document.querySelector('[data-testid="send-button"]') || document.querySelector('#composer-submit-button') || document.querySelector('button[aria-label*="Send"],button[aria-label*="Enviar"]');
  const gerando = () => !!(document.querySelector('[data-testid="stop-button"]') || document.querySelector('button[aria-label*="Stop"],button[aria-label*="Interromper"],button[aria-label*="Parar"]'));
  const turnos = () => [...document.querySelectorAll('article,[data-testid^="conversation-turn"]')];
  const imgsDe = (el) => [...el.querySelectorAll('img')].filter((x) => (x.naturalWidth || x.width) >= 400);
  const geradas = () => { const m = document.querySelector('main') || document.body; let l = [...m.querySelectorAll('[data-testid="generated-image-preview"] img')]; if (!l.length) l = [...m.querySelectorAll('img')]; return l.filter((x) => x.complete && x.naturalWidth >= 400 && !x.closest('[data-message-author-role="user"]') && !x.closest('form')); };
  const srcDe = (x) => x.currentSrc || x.src;
  const LIMITE = /limite|limit|atingiu|reached|tente novamente (mais tarde|em)|try again (later|in)|aguarde|upgrade|plano|plan to|n[aã]o (posso|consigo) (gerar|criar)|can.t (generate|create)|pol[ií]tica|policy/i;
  const baixar = async (img, nome) => {
    try { const r = await fetch(img.currentSrc || img.src, { credentials: 'include' }); const b = await r.blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); return true; }
    catch (e) { log('Nao consegui baixar sozinho:', nome, '- baixe a mao.'); return false; }
  };
  let i = parseInt(localStorage.getItem(KEY) || '0', 10) || 0;
  const feitos = JSON.parse(localStorage.getItem(KEY + '_ok') || '[]'), manual = JSON.parse(localStorage.getItem(KEY + '_manual') || '[]');
  log('Comecando na', i + 1, 'de', ITEMS.length);
  if (i < ITEMS.length) {
    const txt0 = (document.querySelector('main') || document.body).innerText || '', chave = ITEMS[i].p.slice(0, 150), pos = txt0.lastIndexOf(chave), g0 = geradas();
    if (pos >= 0 && g0.length && !/Você disse|You said/.test(txt0.slice(pos + chave.length)) && /Editar|Edit/.test(txt0.slice(pos + chave.length))) {
      const ok0 = await baixar(g0[g0.length - 1], ITEMS[i].n); (ok0 ? feitos : manual).push(ITEMS[i].n); log('Aproveitei a imagem que ja estava pronta:', ITEMS[i].n);
      i++; localStorage.setItem(KEY, String(i)); localStorage.setItem(KEY + '_ok', JSON.stringify(feitos)); localStorage.setItem(KEY + '_manual', JSON.stringify(manual));
      await sleep(5000);
    }
  }
  for (; i < ITEMS.length; i++) {
    const it = ITEMS[i]; status((wk ? '' : '[sem worker] ') + 'gerando ' + (i + 1) + ' de ' + ITEMS.length + ' - ' + it.n);
    const cx = caixa(); if (!cx) return parar('nao achei a caixa de texto do ChatGPT');
    const vistos = new Set(geradas().map(srcDe));
    cx.focus();
    if (it.k || it.u) {
      let blob; try { blob = await new Promise((ok, no) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); c.toBlob((b) => b ? ok(b) : no(new Error('canvas vazio')), 'image/jpeg', 0.95); }; im.onerror = () => no(new Error('foto nao carregou')); im.src = 'https://raw.githubusercontent.com/Tony-Re1s/pecaepronto-imagens/tmp-capas-calhas/f/' + it.k + '.jpg'; }); } catch (e) { return parar('nao consegui carregar a foto de referencia: ' + e.message); }
      const arq = new File([blob], 'referencia.jpg', { type: blob.type || 'image/jpeg' });
      const form = () => cx.closest('form') || document.body;
      const anexado = () => { const f = form(); return !!(f.querySelector('button[aria-label*="Remove"],button[aria-label*="Remover"],button[aria-label*="remove"],[data-testid*="attachment"],[data-testid*="file-thumbnail"]') || [...f.querySelectorAll('img')].some((x) => /^blob:|files\.oaiusercontent|backend-api\/files/.test(x.src))); };
      let ok = false;
      for (const modo of ['input', 'paste', 'drop']) {
        const dt = new DataTransfer(); dt.items.add(arq);
        if (modo === 'input') { const fis = [...document.querySelectorAll('input[type="file"]')].filter((x) => !x.webkitdirectory); if (!fis.length) continue; const fi = fis[0]; fi.files = dt.files; fi.dispatchEvent(new Event('input', { bubbles: true })); fi.dispatchEvent(new Event('change', { bubbles: true })); }
        else if (modo === 'paste') { cx.focus(); cx.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }
        else { const alvo = form(); ['dragenter', 'dragover', 'drop'].forEach((ev) => alvo.dispatchEvent(new DragEvent(ev, { dataTransfer: dt, bubbles: true, cancelable: true }))); }
        for (let k = 0; k < 8 && !ok; k++) { await sleep(1000); ok = anexado(); }
        if (ok) { log('Foto anexada por:', modo); break; }
      }
      if (!ok) return parar('a foto de referencia nao anexou (o ChatGPT bloqueou o anexo por script)');
      await sleep(2500);
    }
    cx.focus();
    if (cx.tagName === 'TEXTAREA') { const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(cx, it.p); cx.dispatchEvent(new Event('input', { bubbles: true })); }
    else { document.execCommand('selectAll', false, null); document.execCommand('insertText', false, it.p); }
    await sleep(1200);
    const be = botaoEnviar(); if (!be || be.disabled) return parar('botao de enviar indisponivel (limite da conta ou pagina mudou)');
    be.click();
    const t0 = Date.now(); let img = null, src0 = '', desde = 0;
    while (Date.now() - t0 < ESPERA_MAX) {
      await sleep(3000);
      const prontas = geradas().filter((x) => !vistos.has(srcDe(x)));
      if (prontas.length) {
        const cand = prontas[prontas.length - 1], s = cand.currentSrc || cand.src;
        if (s !== src0) { src0 = s; desde = Date.now(); continue; }
        const parado = Date.now() - desde;
        if ((parado >= 6000 && !gerando()) || parado >= 25000) { img = cand; break; }
        continue;
      }
      if (Date.now() - t0 > 90e3 && !gerando()) {
        const txt = ((document.querySelector('main') || document.body).innerText || '').slice(-500);
        if (LIMITE.test(txt.replace(it.p, ''))) return parar('o ChatGPT respondeu sem imagem: "' + txt.replace(/\s+/g, ' ').slice(-160) + '"');
      }
    }
    if (!img) return parar('passou de 8 minutos sem imagem');
    const ok = await baixar(img, it.n);
    (ok ? feitos : manual).push(it.n);
    localStorage.setItem(KEY, String(i + 1)); localStorage.setItem(KEY + '_ok', JSON.stringify(feitos)); localStorage.setItem(KEY + '_manual', JSON.stringify(manual));
    log((i + 1) + '/' + ITEMS.length, it.n, ok ? 'baixada' : 'BAIXAR A MAO');
    if (TESTE) return status('TESTE ok: 1 imagem feita (' + it.n + '). Troque TESTE para 0 e cole de novo.', '#06c');
    status('pausa antes da ' + (i + 2) + ' de ' + ITEMS.length);
    await sleep(PAUSA[0] + Math.random() * (PAUSA[1] - PAUSA[0]));
  }
  status('TERMINOU: ' + ITEMS.length + ' imagens' + (manual.length ? ' (' + manual.length + ' para baixar a mao: veja o Console)' : ''), '#06c'); bip();
  if (manual.length) log('Baixar a mao, nesta ordem na conversa:', manual);
})();
