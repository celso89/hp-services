/* HP Services – site público + painel admin (um único ficheiro) */
const HP = { URL: 'https://qgysdvikheabozirwvog.supabase.co', KEY: 'sb_publishable_QknAPml3FpLbLR4TfDhFaQ_Lb80h6gG', ADMIN_DOMAIN: '@hpservices.app', ADMIN_PATH: 'assets/admin.html' };
const db = window.supabase ? supabase.createClient(HP.URL, HP.KEY) : null;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* ===== Poupança de créditos do Cloudinary =====
   1) TODAS as imagens usam a MESMA transformação (um só derivado por foto, guardado em cache na CDN).
   2) As fotos são comprimidas no navegador ANTES de subir (~150-250 KB em vez de 4-8 MB).
   3) Vídeo: um só derivado, sem poster extra, e limite de tamanho no envio. */
const IMG_T = 'f_auto,q_auto,w_800,c_limit', VID_T = 'q_auto,f_auto,w_960,c_limit', VID_MAX_MB = 50;
const opt = u => u && u.includes('/upload/') ? u.replace('/upload/', '/upload/' + IMG_T + '/') : u; // 2º argumento (tamanho) é ignorado de propósito
const note = (id, m, c = '') => { $(id).innerHTML = `<div class="msg ${c}">${esc(m)}</div>`; };
const fdate = d => new Date(d + 'T00:00').toLocaleDateString('pt-PT');
const flag = cc => cc && cc.length === 2 ? String.fromCodePoint(...[...cc.toUpperCase()].map(c => 127397 + c.charCodeAt())) : '🌐';
const CATS = { evento: 'Eventos', trabalho: 'Trabalhos', servico: 'Serviços', noticia: 'Novidades' };

/* ================= QR CODE profissional (próprio, sem bibliotecas) – correção de erro nível H, versões 1-10 ================= */
const QR = (() => {
  const ECB = [0, [17, [[1, 9]]], [28, [[1, 16]]], [22, [[2, 13]]], [16, [[4, 9]]], [22, [[2, 11], [2, 12]]], [28, [[4, 15]]], [26, [[4, 13], [1, 14]]], [26, [[4, 14], [2, 15]]], [24, [[4, 12], [4, 13]]], [28, [[6, 15], [2, 16]]]];
  const ALIGN = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const EXP = new Array(512), LOG = new Array(256); let x = 1;
  for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0, bit = (v, i) => ((v >>> i) & 1) === 1;
  const gen = n => { let g = [1]; for (let i = 0; i < n; i++) { const ng = new Array(g.length + 1).fill(0); for (let j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= mul(g[j], EXP[i]); } g = ng; } return g; };
  const rs = (data, n) => { const g = gen(n), r = new Array(n).fill(0); for (const d of data) { const f = d ^ r[0]; r.shift(); r.push(0); if (f) for (let i = 0; i < n; i++) r[i] ^= mul(g[i + 1], f); } return r; };
  const dcw = v => ECB[v][1].reduce((s, [n, d]) => s + n * d, 0);
  function make(text) {
    const bytes = [...new TextEncoder().encode(text)]; let ver = 0;
    for (let v = 1; v <= 10; v++) if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= dcw(v) * 8) { ver = v; break; }
    if (!ver) throw new Error('Link demasiado longo para o QR');
    const cap = dcw(ver) * 8, bits = [], put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(b => put(b, 8)); put(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0);
    const cw = []; for (let i = 0; i < bits.length; i += 8) { let v = 0; for (let j = 0; j < 8; j++) v = v << 1 | bits[i + j]; cw.push(v); }
    for (let p = 0; cw.length < cap / 8; p ^= 1) cw.push(p ? 0x11 : 0xec);
    const [ec, gr] = ECB[ver], blocks = []; let pos = 0;
    gr.forEach(([n, d]) => { for (let i = 0; i < n; i++) { blocks.push(cw.slice(pos, pos + d)); pos += d; } });
    const ecs = blocks.map(b => rs(b, ec)), out = [], maxd = Math.max(...blocks.map(b => b.length));
    for (let i = 0; i < maxd; i++) blocks.forEach(b => { if (i < b.length) out.push(b[i]); }); for (let i = 0; i < ec; i++) ecs.forEach(e => out.push(e[i]));
    const N = 17 + 4 * ver, M = Array.from({ length: N }, () => Array(N).fill(false)), F = Array.from({ length: N }, () => Array(N).fill(false)), D = Array.from({ length: N }, () => Array(N).fill(false));
    const setF = (r, c, v) => { M[r][c] = v; F[r][c] = true; };
    [[0, 0], [0, N - 7], [N - 7, 0]].forEach(([r0, c0]) => { for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) { const r = r0 + dr, c = c0 + dc; if (r < 0 || c < 0 || r >= N || c >= N) continue; setF(r, c, dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 && (dr == 0 || dr == 6 || dc == 0 || dc == 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4))); } });
    for (let i = 8; i < N - 8; i++) { setF(6, i, i % 2 == 0); setF(i, 6, i % 2 == 0); }
    const al = ALIGN[ver]; al.forEach((r, i) => al.forEach((c, j) => { if ((i == 0 && j == 0) || (i == 0 && j == al.length - 1) || (i == al.length - 1 && j == 0)) return; for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) setF(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) != 1); }));
    setF(N - 8, 8, true);
    for (let i = 0; i < 9; i++) { if (!F[8][i]) setF(8, i, false); if (!F[i][8]) setF(i, 8, false); }
    for (let i = 0; i < 8; i++) { if (!F[8][N - 1 - i]) setF(8, N - 1 - i, false); if (!F[N - 1 - i][8]) setF(N - 1 - i, 8, false); }
    if (ver >= 7) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { setF(i, N - 11 + j, false); setF(N - 11 + j, i, false); }
    const all = []; out.forEach(b => { for (let i = 7; i >= 0; i--) all.push((b >> i) & 1); });
    let k = 0, up = true;
    for (let c = N - 1; c > 0; c -= 2) { if (c == 6) c--; for (let i = 0; i < N; i++) { const r = up ? N - 1 - i : i; for (let d = 0; d < 2; d++) { const cc = c - d; if (!F[r][cc]) { M[r][cc] = k < all.length && all[k] == 1; k++; D[r][cc] = true; } } } up = !up; }
    const masks = [(r, c) => (r + c) % 2 == 0, (r, c) => r % 2 == 0, (r, c) => c % 3 == 0, (r, c) => (r + c) % 3 == 0, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 == 0, (r, c) => (r * c) % 2 + (r * c) % 3 == 0, (r, c) => ((r * c) % 2 + (r * c) % 3) % 2 == 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 == 0];
    const fmt = (X, m) => {
      const data = (2 << 3) | m; let rem = data; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537); const bits = ((data << 10) | rem) ^ 0x5412, s = (x, y, i) => { X[y][x] = bit(bits, i); };
      for (let i = 0; i <= 5; i++) s(8, i, i); s(8, 7, 6); s(8, 8, 7); s(7, 8, 8); for (let i = 9; i < 15; i++) s(14 - i, 8, i);
      for (let i = 0; i < 8; i++) s(N - 1 - i, 8, i); for (let i = 8; i < 15; i++) s(8, N - 15 + i, i); X[N - 8][8] = true;
      if (ver >= 7) { let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const vb = (ver << 12) | r; for (let i = 0; i < 18; i++) { const a = N - 11 + i % 3, b = Math.floor(i / 3); X[b][a] = bit(vb, i); X[a][b] = bit(vb, i); } }
    };
    const penalty = X => {
      let p = 0;
      for (let t = 0; t < 2; t++) for (let i = 0; i < N; i++) { let run = 1; for (let j = 1; j < N; j++) { const a = t ? X[j][i] : X[i][j], b = t ? X[j - 1][i] : X[i][j - 1]; if (a === b) { run++; if (run == 5) p += 3; else if (run > 5) p++; } else run = 1; } }
      for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) { const v = X[r][c]; if (v === X[r][c + 1] && v === X[r + 1][c] && v === X[r + 1][c + 1]) p += 3; }
      const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
      for (let t = 0; t < 2; t++) for (let i = 0; i < N; i++) for (let j = 0; j <= N - 11; j++) { let m1 = true, m2 = true; for (let q = 0; q < 11; q++) { const v = (t ? X[j + q][i] : X[i][j + q]) ? 1 : 0; if (v !== p1[q]) m1 = false; if (v !== p2[q]) m2 = false; } if (m1) p += 40; if (m2) p += 40; }
      let dk = 0; X.forEach(r => r.forEach(v => { if (v) dk++; })); return p + Math.floor(Math.abs(dk * 20 - N * N * 10) / (N * N)) * 10;
    };
    let best = null, bp = 1e9;
    for (let m = 0; m < 8; m++) { const X = M.map((row, r) => row.map((v, c) => D[r][c] && masks[m](r, c) ? !v : v)); fmt(X, m); const p = penalty(X); if (p < bp) { bp = p; best = X; } }
    return { n: N, m: best };
  }
  return { make };
})();
const ICON_SRC = () => document.body.dataset.page === 'admin' ? 'icon.png' : 'assets/icon.png';
const qrIcon = () => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = ICON_SRC(); });
function qrShapes(q, o) {
  const N = q.n, S = [], rad = o.style === 'sq' ? 0 : .3, ink = '#0b0b10', red = o.theme === 'black' ? ink : '#e8171f';
  const L = o.logo ? Math.max(5, Math.round(N * .22)) : 0, s = (N - L) / 2, e = s + L;
  const eye = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= N - 7) || (r >= N - 7 && c < 7);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (!q.m[r][c] || eye(r, c)) continue;
    if (L && c + .5 > s - .7 && c + .5 < e + .7 && r + .5 > s - .7 && r + .5 < e + .7) continue;
    S.push({ x: c, y: r, w: 1, h: 1, r: rad, f: ink });
  }
  [[0, 0], [0, N - 7], [N - 7, 0]].forEach(([r, c]) => { S.push({ x: c, y: r, w: 7, h: 7, r: rad ? 1.0 : 0, f: red }); S.push({ x: c + 1, y: r + 1, w: 5, h: 5, r: rad ? .6 : 0, f: '#fff' }); S.push({ x: c + 2, y: r + 2, w: 3, h: 3, r: rad ? .8 : 0, f: ink }); });
  if (L) { S.push({ x: s, y: s, w: L, h: L, r: 1.2, f: '#fff' }); S.push({ x: s + .4, y: s + .4, w: L - .8, h: L - .8, r: 1, f: '#e8171f' }); }
  return { S, L, s };
}
async function qrDraw(cv, text, o = {}) {
  const q = QR.make(text), N = q.n, quiet = 4, px = o.size || 600, cell = px / (N + quiet * 2), cap = o.caption ? Math.round(px * .17) : 0, off = quiet * cell;
  cv.width = px; cv.height = px + cap; const x = cv.getContext('2d'), rr = (a, b, w, h, r, f) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); x.fillStyle = f; x.fill(); };
  x.clearRect(0, 0, cv.width, cv.height); rr(0, 0, px, px + cap, px * .05, '#fff');
  const { S, L, s } = qrShapes(q, o); S.forEach(h => rr(off + h.x * cell, off + h.y * cell, h.w * cell, h.h * cell, h.r * cell, h.f));
  if (L) { const img = await qrIcon(); if (img) { const iw = (L - .8) * cell * .8, ih = iw * img.height / img.width; x.drawImage(img, off + (s + L / 2) * cell - iw / 2, off + (s + L / 2) * cell - ih / 2, iw, ih); } }
  if (cap) { rr(px * .38, px + cap * .08, px * .24, Math.max(3, px * .011), 4, '#e8171f'); x.textAlign = 'center'; x.fillStyle = '#0b0b10'; x.font = `800 ${px * .055}px "Segoe UI",Arial,sans-serif`; x.fillText('HP Services', px / 2, px + cap * .52); x.fillStyle = '#555'; x.font = `600 ${px * .031}px "Segoe UI",Arial,sans-serif`; x.fillText('Language Connects Worlds', px / 2, px + cap * .8); }
}
async function qrSVG(text, o = {}) {
  const q = QR.make(text), { S, L, s } = qrShapes(q, o), quiet = 4, W = q.n + quiet * 2;
  const g = S.map(h => `<rect x="${h.x + quiet}" y="${h.y + quiet}" width="${h.w}" height="${h.h}" rx="${h.r}" fill="${h.f}"/>`).join(''); let logo = '';
  if (L) { const img = await qrIcon(); if (img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); const iw = (L - .8) * .8, ih = iw * img.height / img.width; logo = `<image x="${quiet + s + L / 2 - iw / 2}" y="${quiet + s + L / 2 - ih / 2}" width="${iw}" height="${ih}" href="${c.toDataURL('image/png')}"/>`; } }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}"><rect width="${W}" height="${W}" rx="${W * .05}" fill="#fff"/>${g}${logo}</svg>`;
}
function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
async function qrPNG(text, o) { const c = document.createElement('canvas'); await qrDraw(c, text, { ...o, size: 1400 }); return new Promise(r => c.toBlob(r, 'image/png')); }
async function copyText(t) { try { await navigator.clipboard.writeText(t); } catch (e) { const i = document.createElement('input'); i.value = t; document.body.appendChild(i); i.select(); document.execCommand('copy'); i.remove(); } }

/* ================= DEFINIÇÕES EDITÁVEIS (redes, textos, foto, link) ================= */
const SET = {};
const DEF_SOC = { instagram: 'https://www.instagram.com/pedrohelio934?igsh=NW4zYzJ5ZHJjMWxs', facebook: 'https://www.facebook.com/hesleydasilva.tj', linkedin: 'https://www.linkedin.com/in/hélio-pedro-a617a4345' };
async function loadSettings() { if (!db) return; try { const { data } = await db.from('hp_settings').select('data').eq('id', 1).maybeSingle(); Object.keys(SET).forEach(k => delete SET[k]); Object.assign(SET, data?.data || {}); } catch (e) {} }
function clean(h) { // só permite formatação simples nos textos editados
  const t = document.createElement('template'); t.innerHTML = String(h ?? ''); const ok = new Set(['B', 'STRONG', 'I', 'EM', 'SPAN', 'BR', 'U']);
  const walk = n => [...n.childNodes].forEach(c => { if (c.nodeType === 1) { if (!ok.has(c.tagName)) { c.replaceWith(document.createTextNode(c.textContent)); return; } [...c.attributes].forEach(a => c.removeAttribute(a.name)); walk(c); } });
  walk(t.content); return t.innerHTML;
}
const siteBase = () => (SET.site_url || '').trim() || (location.origin + location.pathname).replace(/assets\/admin\.html$/, '').replace(/index\.html$/, '');


/* ================= VÍDEO: otimização, autoplay e adaptação ao formato ================= */
const vopt = u => u && u.includes('/upload/') ? u.replace('/upload/', '/upload/' + VID_T + '/') : u;
const vidHTML = u => `<div class="vid"><video src="${esc(vopt(u))}#t=0.1" muted loop playsinline preload="metadata" controls controlsList="nodownload"></video><button class="snd" type="button" aria-label="Som / Sound">🔇</button></div>`;
let vobs;
function setupVideos(root = document) {
  if (!vobs && 'IntersectionObserver' in window) vobs = new IntersectionObserver(es => es.forEach(e => { const v = e.target; e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }), { threshold: .45 });
  root.querySelectorAll('.vid video').forEach(v => {
    if (v.dataset.ok) return; v.dataset.ok = 1; v.muted = true;
    v.addEventListener('loadedmetadata', () => { if (v.videoWidth) v.parentElement.style.aspectRatio = v.videoWidth + ' / ' + v.videoHeight; });
    vobs ? vobs.observe(v) : v.play().catch(() => {});
    const b = v.parentElement.querySelector('.snd');
    if (b) b.onclick = () => { v.muted = !v.muted; b.textContent = v.muted ? '🔇' : '🔊'; if (!v.muted) v.play().catch(() => {}); };
  });
}

/* ================= IDIOMAS (PT padrão no HTML · EN aqui) ================= */
const EN = {
  n_home:'Home', n_about:'About', n_svc:'Services', n_ev:'Events', n_book:'Book',
  h_founder:'Founder of HP Services', t_kick:'Explore HP Services',
  h_kick:'Translation · English Teaching', h_p:'Professional translation with security, accuracy and on-time delivery. Online and in-person English course for those who want to hear, practice and perform.',
  b_now:'Book now', b_svc:'View services', s1:'translation languages', s2:'class platform', s3:'online & in person', s4:'confidentiality',
  t_do:'What would you like to <span>do</span>?', t1h:'Meet Hélio', t1p:'Who he is and why choose HP Services.', t_see:'View →',
  t2h:'Services', t2p:'Document translation and English course.', t3h:'Events & work', t3p:'Where he has been and what he has done.', t4h:'Book', t4p:'Choose the service, the day and the time.', t4b:'Book →',
  a_kick:'Get to know me', a_of:'About', a_role:'Translator · English Teacher',
  a_bio:'Founder of HP Services, a company dedicated to connecting people and businesses through language. I work with translation of personal and professional documents and with English teaching, always with commitment, rigor and discretion.',
  w_h:'Why choose <span>HP Services</span>?', w1h:'On-time delivery', w1p:'Commitment to deadlines and service follow-up from start to finish.',
  w2h:'Authentication and legal procedures', w2p:'Support for documents that need sworn translation and authentication, as applicable.',
  w3h:'Care and confidentiality', w3p:'Your documents are handled with security, attention to detail and professionalism.',
  p1:'Choose the service', p2:'Pick day and time', p3:'Get the confirmation', p4:'Service delivered',
  v_kick:'Language solutions', v_h:'My <span>services</span>', vA_h:'Document translation',
  vA_p:'Personal and professional documents translated with precision, with support for sworn translation and authentication, as applicable.',
  g1:'Diplomas', g2:'Certificates', g3:'Contracts', g4:'Business documents', g5:'Travel', g6:'Studies',
  l1:'English', l2:'French', l3:'Mandarin', l4:'Spanish', l5:'Russian', vA_b:'Book translation',
  vB_h:'English Course', vB_p:'Learn English in a different way: <b>Hear · Practice · Perform</b>. Online or in person, in a group or one-to-one, also with home lessons.',
  k1:'24/7 class system with study materials at any time', k2:'Professional follow-up, with guidance and correction', k3:'Speaking & Listening practice with native speakers', k4:'International certificate at the end of each level', vB_b:'Book a lesson',
  e_kick:'Portfolio', e_h:'Events & <span>work</span>', e_sub:'Events I have attended and work I have done.',
  r_kick:'Schedule', r_h:'Book your <span>service</span>', r_next:'Upcoming appointments', r_none:'No public appointments for now.',
  r1:'No commitment until confirmed', r2:'Reply by phone or WhatsApp', r3:'Data handled confidentially',
  f_name:'Full name *', f_phone:'Phone / WhatsApp *', f_svc:'Service *', f_mode:'Mode', f_date:'Date *', f_time:'Preferred time', f_msg:'Message',
  f_ph:'Tell us what you need (type of document, English level, etc.)', f_send:'Send booking request',
  o_sel:'Select…', o_tr:'Document translation', o_sw:'Sworn translation', o_en:'English Course', o_ot:'Other', m_in:'In person', m_home:'At home', m_na:'Not applicable',
  sh_h:'Share the site', sh_scan:'Point your phone camera at the code to open the site.', sh_copy:'Copy link', sh_more:'More…', sh_dl:'Download QR', sh_btn:'Share',
  c_all:'All', c_evento:'Events', c_trabalho:'Work', c_servico:'Services', c_noticia:'News', d_loading:'Loading…', d_soon:'New content coming soon.',
  d_fill:'Please fill in name, phone, service and date.', d_send:'Sending…', d_fail:'Could not send. Please try again or contact us on social media.', d_ok:'Request sent, {n}! We will contact you to confirm.', d_copied:'Copied!'
};
const PTD = { c_all:'Todos', c_evento:'Eventos', c_trabalho:'Trabalhos', c_servico:'Serviços', c_noticia:'Novidades', d_loading:'A carregar…', d_soon:'Em breve novos conteúdos.',
  d_fill:'Preencha nome, telefone, serviço e data.', d_send:'A enviar…', d_fail:'Não foi possível enviar. Tente novamente ou contacte-nos nas redes sociais.', d_ok:'Pedido enviado, {n}! Vamos entrar em contacto para confirmar.', d_copied:'Copiado!', share_title:'HP Services – Language Connects Worlds' };
const DEF_HEAD = 'Tradutor · Professor de Inglês · Intérprete';

/* ================= SITE PÚBLICO (telas por hash: #inicio #sobre #servicos #portfolio #agendar) ================= */
const SHARE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
function site() {
  const VIEWS = ['inicio', 'sobre', 'servicos', 'portfolio', 'agendar'], loaders = {}, done = {};
  const today = new Date().toISOString().slice(0, 10);
  let posts = [], agenda = [], prof = null, cat = 'all', lang = 'pt', pl = false, al = false;
  try { lang = localStorage.getItem('hp_lang') === 'en' ? 'en' : 'pt'; } catch (e) {}
  const T = k => (lang === 'en' ? EN[k] : PTD[k]) || PTD[k] || k;
  const L = (p, f) => (lang === 'en' && p[f + '_en']) || p[f];
  const fd = d => new Date(d + 'T00:00').toLocaleDateString(lang === 'en' ? 'en-GB' : 'pt-PT');
  $('yr').textContent = new Date().getFullYear(); $('bd').min = today;
  $('fsoc').innerHTML = $('soc').innerHTML; // ícones sociais também no rodapé
  const SOC = { ig: 'instagram', fb: 'facebook', li: 'linkedin' };
  let n = 0, t; // acesso escondido: 5 cliques rápidos no logótipo
  $('logo').addEventListener('click', () => { n++; clearTimeout(t); t = setTimeout(() => n = 0, 1500); if (n >= 5) location.href = HP.ADMIN_PATH; });
  document.querySelectorAll('[data-svc]').forEach(a => a.addEventListener('click', () => { $('bs').value = a.dataset.svc; }));

  function renderAgenda() {
    if (!al || !agenda.length) return;
    $('agendaList').innerHTML = agenda.map(a => { const d = new Date(a.event_date + 'T00:00'); return `<article class="ag"><div class="dt"><b>${d.getDate()}</b><span>${d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'pt-PT', { month: 'short' })}</span></div><div><h3>${esc(L(a, 'title'))}</h3><div class="meta">${a.location ? '📍 ' + esc(a.location) : ''}</div><p>${esc(L(a, 'body'))}</p></div></article>`; }).join('');
  }
  function render() {
    if (!pl) { $('posts').innerHTML = `<p class="empty">${T('d_loading')}</p>`; return; }
    const f = $('filters'), keys = ['evento', 'trabalho', 'servico', 'noticia'];
    f.innerHTML = ['all', ...keys].map(k => `<button class="${k === cat ? 'on' : ''}" data-k="${k}">${T('c_' + k)}</button>`).join('');
    f.querySelectorAll('button').forEach(b => b.onclick = () => { cat = b.dataset.k; render(); });
    const list = posts.filter(p => cat === 'all' || p.category === cat);
    $('posts').innerHTML = list.length ? list.map((p, i) => `<article class="card">
      ${p.media?.length ? `<div class="media">${p.media.slice(0, 4).map(m => m.type === 'video' ? vidHTML(m.url) : `<img loading="lazy" src="${esc(opt(m.url))}" data-full="${esc(m.url)}" alt="">`).join('')}</div>` : ''}
      <div class="b"><span class="tag">${esc(T('c_' + p.category))}</span><h3>${esc(L(p, 'title'))}</h3>
      <div class="meta">${p.event_date ? fd(p.event_date) : ''}${p.location ? ' · 📍 ' + esc(p.location) : ''}</div><p>${esc(L(p, 'body'))}</p><button class="pshare" data-i="${i}" type="button" aria-label="${T('sh_btn')}">${SHARE_SVG} ${T('sh_btn')}</button></div></article>`).join('') : `<p class="empty">${T('d_soon')}</p>`;
    setupVideos($('posts'));
    document.querySelectorAll('.pshare').forEach(b => b.onclick = () => openShare(siteBase() + '#portfolio', L(list[+b.dataset.i], 'title')));
    document.querySelectorAll('.media img').forEach(i => i.onclick = () => { $('lb').firstElementChild.src = i.dataset.full; $('lb').style.display = 'flex'; });
  }
  function applyProfile() {
    if (!prof || Array.isArray(prof)) return;
    if (prof.name) $('pname').textContent = prof.name;
    const customHead = prof.headline && prof.headline !== DEF_HEAD;
    if (customHead || prof.headline_en) { $('pheadline').removeAttribute('data-t'); $('pheadline').textContent = L(prof, 'headline'); }
    if ((prof.bio && !prof.bio.startsWith('Edite esta')) || prof.bio_en) { $('pbio').removeAttribute('data-t'); $('pbio').textContent = L(prof, 'bio'); }
    $('pcontact').innerHTML = [prof.phone && '📞 ' + prof.phone, prof.email && '✉️ ' + prof.email, prof.location && '📍 ' + prof.location].filter(Boolean).map(esc).join(' &nbsp;·&nbsp; ');
  }
  function applyLang() {
    const ov = SET.texts || {};
    document.querySelectorAll('[data-t]').forEach(el => { const k = el.dataset.t, o = ov[k] || {}; if (el.dataset.pt === undefined) el.dataset.pt = el.innerHTML; el.innerHTML = clean(lang === 'en' ? (o.en ?? EN[k] ?? o.pt ?? el.dataset.pt) : (o.pt ?? el.dataset.pt)); });
    document.querySelectorAll('[data-tp]').forEach(el => { const k = el.dataset.tp, o = ov[k] || {}; if (el.dataset.pt === undefined) el.dataset.pt = el.placeholder; el.placeholder = lang === 'en' ? (o.en ?? EN[k] ?? el.dataset.pt) : (o.pt ?? el.dataset.pt); });
    $('lang').textContent = lang === 'en' ? 'PT' : 'EN'; document.documentElement.lang = lang;
    applyProfile(); render(); renderAgenda();
  }
  $('lang').onclick = () => { lang = lang === 'en' ? 'pt' : 'en'; try { localStorage.setItem('hp_lang', lang); } catch (e) {} applyLang(); };

  function go() {
    let v = (location.hash || '#inicio').slice(1); if (!VIEWS.includes(v)) v = 'inicio';
    VIEWS.forEach(x => $('v-' + x).hidden = x !== v);
    document.querySelectorAll('#menu a').forEach(a => {
      const current = a.getAttribute('href') === '#' + v;
      a.classList.toggle('on', current);
      if (current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    scrollTo(0, 0);
    if (!done[v] && loaders[v] && db) { done[v] = 1; loaders[v](); }
  }
  addEventListener('hashchange', go);
  $('lb').onclick = () => $('lb').style.display = 'none';

  loaders.sobre = async () => { const { data } = await db.from('hp_profile').select('*').eq('id', 1).single(); prof = data; applyProfile(); };
  loaders.portfolio = async () => {
    const { data } = await db.from('hp_posts').select('*').eq('published', true).neq('category', 'agenda').order('event_date', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false });
    posts = data || []; pl = true; render();
  };
  loaders.agendar = async () => {
    const { data } = await db.from('hp_posts').select('*').eq('published', true).eq('category', 'agenda').gte('event_date', today).order('event_date');
    agenda = data || []; al = true; renderAgenda();
  };

  $('bform').addEventListener('submit', async e => {
    e.preventDefault(); if ($('hp').value || !db) return;
    const name = $('bn').value.trim(), phone = $('bp').value.trim(), service = $('bs').value, date = $('bd').value;
    if (name.length < 2 || phone.length < 6 || !service || !date) return note('bmsg', T('d_fill'), 'err');
    $('bgo').disabled = true; note('bmsg', T('d_send'));
    const { error } = await db.from('hp_bookings').insert({ name, phone, email: $('be').value.trim() || null, service, mode: $('bm').value, booking_date: date, booking_time: $('bt').value || null, message: $('bg').value.trim() || null });
    $('bgo').disabled = false;
    if (error) return note('bmsg', T('d_fail'), 'err');
    $('bform').reset(); note('bmsg', T('d_ok').replace('{n}', name.split(' ')[0]), 'ok');
  });

  function applySettings() {
    document.querySelectorAll('#soc .sbtn,#fsoc .sbtn').forEach(a => { const k = SOC[[...a.classList].find(c => SOC[c])], v = SET.social?.[k]; if (v !== undefined) { a.hidden = !v; if (v) a.href = v; } });
    if (SET.hero_image) document.querySelector('.pic img').src = opt(SET.hero_image, 900);
    applyLang();
  }
  /* partilhar + QR code */
  const shOpts = { style: 'round', theme: 'hp', logo: true, caption: true };
  let shUrl = '', shTitle = '';
  function openShare(url, title) {
    shUrl = url; shTitle = title || T('share_title'); $('shlink').value = url;
    const e = encodeURIComponent, tx = e(shTitle + ' ' + url);
    $('shwa').href = 'https://wa.me/?text=' + tx; $('shfb').href = 'https://www.facebook.com/sharer/sharer.php?u=' + e(url);
    $('shli').href = 'https://www.linkedin.com/sharing/share-offsite/?url=' + e(url); $('shem').href = 'mailto:?subject=' + e(shTitle) + '&body=' + e(url);
    $('shnat').hidden = !navigator.share; $('shm').hidden = false; document.body.style.overflow = 'hidden';
    qrDraw($('shqr'), url, { ...shOpts, size: 520 }).catch(() => {});
  }
  const closeShare = () => { $('shm').hidden = true; document.body.style.overflow = ''; };
  $('shareBtn').onclick = () => openShare(siteBase(), T('share_title')); $('fshare').onclick = () => openShare(siteBase(), T('share_title'));
  $('shx').onclick = closeShare; $('shm').addEventListener('click', e => { if (e.target === $('shm')) closeShare(); }); addEventListener('keydown', e => { if (e.key === 'Escape') closeShare(); });
  $('shcopy').onclick = async () => { await copyText(shUrl); const b = $('shcopy'), o = b.textContent; b.textContent = T('d_copied'); setTimeout(() => b.textContent = o, 1800); };
  $('shnat').onclick = () => navigator.share({ title: shTitle, text: shTitle, url: shUrl }).catch(() => {});
  $('shdl').onclick = async () => download('hp-services-qr.png', await qrPNG(shUrl, shOpts));

  applyLang(); go(); loadSettings().then(applySettings);
  if (db) (async () => { // visitas por zona
    try {
      if (sessionStorage.hpv) return; sessionStorage.hpv = crypto.randomUUID();
      const g = await (await fetch('https://ipwho.is/')).json();
      await db.from('hp_visits').insert({ session_id: sessionStorage.hpv, country: g.country || 'Desconhecido', country_code: g.country_code || '', region: g.region || '', city: g.city || '', path: location.pathname });
    } catch (e) {}
  })();
}

/* ================= PAINEL ADMIN ================= */
function admin() {
  let media = [], editId = null, known = null;
  const show = async () => {
    $('loginBox').style.display = 'none'; $('app').style.display = 'block';
    loadDash(); loadPosts(); loadProfile(); loadSite().then(initQR); await loadBookings(); live();
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  };
  db.auth.getSession().then(({ data }) => data.session ? show() : $('loginBox').style.display = 'block');
  $('go').onclick = async () => {
    const u = $('u').value.trim().toLowerCase();
    const { error } = await db.auth.signInWithPassword({ email: u.includes('@') ? u : u + HP.ADMIN_DOMAIN, password: $('p').value });
    error ? note('lmsg', 'Credenciais inválidas.', 'err') : show();
  };
  $('p').addEventListener('keydown', e => e.key === 'Enter' && $('go').click());
  $('out').onclick = async e => { e.preventDefault(); await db.auth.signOut(); location.reload(); };
  document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
    ['dash', 'book', 'posts', 'site', 'qr', 'prof'].forEach(t => $(t).style.display = t === b.dataset.t ? 'block' : 'none');
    document.querySelectorAll('.tabs button').forEach(x => x.className = 'btn' + (x === b ? '' : ' o'));
  });

  /* --- Agendamentos + notificações --- */
  const toast = m => { const t = $('toast'); t.textContent = m; t.style.display = 'block'; setTimeout(() => t.style.display = 'none', 7000); };
  const beep = () => { try { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.value = .15; o.start(); o.stop(c.currentTime + .25); } catch (e) {} };
  const alertNew = b => {
    const m = `🔔 Novo agendamento: ${b.name} quer "${b.service}" em ${fdate(b.booking_date)}${b.booking_time ? ' às ' + b.booking_time : ''}`;
    toast(m); beep(); if (window.Notification && Notification.permission === 'granted') new Notification('HP Services', { body: m });
  };
  async function loadBookings(silent) {
    const { data } = await db.from('hp_bookings').select('*').order('created_at', { ascending: false });
    const list = data || [];
    if (known) list.filter(b => !known.has(b.id)).forEach(alertNew);
    known = new Set(list.map(b => b.id));
    const novos = list.filter(b => b.status === 'novo').length;
    $('badge').style.display = novos ? 'inline' : 'none'; $('badge').textContent = novos; document.title = (novos ? `(${novos}) ` : '') + 'Painel';
    $('blist').innerHTML = list.map(b => `<div class="it ${b.status === 'novo' ? 'new' : ''}"><div><b>${esc(b.name)}</b> <span class="st ${b.status}">${b.status}</span>
      <div class="meta">${esc(b.service)} · ${esc(b.mode || '')} · 📅 ${fdate(b.booking_date)} ${esc(b.booking_time || '')}</div>
      <div class="meta">📞 <a href="https://wa.me/${b.phone.replace(/\D/g, '')}" target="_blank" rel="noopener">${esc(b.phone)}</a>${b.email ? ' · ✉️ ' + esc(b.email) : ''}</div>
      ${b.message ? `<div class="meta">“${esc(b.message)}”</div>` : ''}<div class="meta">Recebido a ${new Date(b.created_at).toLocaleString('pt-PT')}</div></div>
      <div><button class="btn sm y" data-s="confirmado" data-id="${b.id}">Confirmar</button> <button class="btn sm" data-s="concluido" data-id="${b.id}">Concluído</button> <button class="btn sm d" data-s="cancelado" data-id="${b.id}">Cancelar</button> <button class="btn sm o" data-del="${b.id}">🗑</button></div></div>`).join('') || '<p class="pad meta" style="padding:18px">Ainda sem agendamentos.</p>';
    $('blist').querySelectorAll('[data-s]').forEach(x => x.onclick = async () => { await db.from('hp_bookings').update({ status: x.dataset.s }).eq('id', x.dataset.id); loadBookings(); });
    $('blist').querySelectorAll('[data-del]').forEach(x => x.onclick = async () => { if (confirm('Apagar este agendamento?')) { await db.from('hp_bookings').delete().eq('id', x.dataset.del); loadBookings(); } });
  }
  function live() {
    db.channel('hp-bookings').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'hp_bookings' }, () => loadBookings()).subscribe();
    setInterval(loadBookings, 45000); // reserva caso o tempo real falhe
  }

  /* --- Crescimento por zonas --- */
  const top = (arr, key, n = 8) => { const m = {}; arr.forEach(v => { const k = key(v); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n); };
  const rows = (l, label) => { const mx = l[0]?.[1] || 1; return l.length ? l.map(([k, v]) => `<div class="row"><span>${label(k)}</span><div class="t"><i style="width:${v / mx * 100}%"></i></div><b>${v}</b></div>`).join('') : '<p class="meta">Sem dados ainda.</p>'; };
  async function loadDash() {
    const since = new Date(Date.now() - 90 * 864e5).toISOString();
    const { data, error } = await db.from('hp_visits').select('created_at,session_id,country,country_code,city').gte('created_at', since).order('created_at', { ascending: false }).limit(10000);
    if (error) return $('dash').innerHTML = `<div class="msg err">${esc(error.message)}</div>`;
    const v = data || [], day = d => new Date(d).toISOString().slice(0, 10), td = day(Date.now());
    const days = [...Array(14)].map((_, i) => day(Date.now() - (13 - i) * 864e5)), cnt = days.map(d => v.filter(x => day(x.created_at) === d).length), mx = Math.max(...cnt, 1);
    const countries = top(v, x => x.country + '|' + x.country_code), cities = top(v, x => x.city ? x.city + ', ' + x.country : null);
    $('dash').innerHTML = `<div class="kpis"><div class="card kpi"><b>${v.length}</b>Visitas (90 dias)</div><div class="card kpi"><b>${new Set(v.map(x => x.session_id)).size}</b>Visitantes únicos</div>
    <div class="card kpi"><b>${v.filter(x => day(x.created_at) === td).length}</b>Hoje</div><div class="card kpi"><b>${v.filter(x => Date.now() - new Date(x.created_at) < 30 * 864e5).length}</b>Últimos 30 dias</div><div class="card kpi"><b>${countries.length}</b>Países alcançados</div></div>
    <div class="card pad"><h3>Visitas – últimos 14 dias</h3><div class="bars" style="margin-bottom:20px">${cnt.map((c, i) => `<div style="height:${c / mx * 100}%" title="${c}"><i>${days[i].slice(8)}</i></div>`).join('')}</div></div>
    <div class="two" style="margin-top:18px"><div class="card pad"><h3>🌍 Por país</h3>${rows(countries, k => { const [n, c] = k.split('|'); return flag(c) + ' ' + esc(n); })}</div><div class="card pad"><h3>📍 Por cidade</h3>${rows(cities, esc)}</div></div>`;
  }

  /* --- Publicações --- */
  async function loadPosts() {
    const { data } = await db.from('hp_posts').select('*').order('created_at', { ascending: false });
    $('plist').innerHTML = (data || []).map(p => `<div class="it"><div><b>${esc(p.title)}</b><div class="meta">${esc(p.category)} · ${p.published ? 'publicado' : 'rascunho'} · ${p.media.length} ficheiro(s)</div></div><div><button class="btn sm" data-e="${p.id}">Editar</button> <button class="btn sm d" data-d="${p.id}">Apagar</button></div></div>`).join('') || '<p class="meta" style="padding:18px">Sem publicações.</p>';
    $('plist').querySelectorAll('[data-e]').forEach(b => b.onclick = () => edit(data.find(p => p.id === b.dataset.e)));
    $('plist').querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { if (confirm('Apagar esta publicação?')) { await db.from('hp_posts').delete().eq('id', b.dataset.d); loadPosts(); } });
  }
  const thumbs = () => { $('fthumbs').innerHTML = media.map((m, i) => `<div>${m.type === 'video' ? `<video src="${esc(vopt(m.url))}#t=0.5" muted playsinline preload="metadata"></video>` : `<img src="${esc(opt(m.url))}">`}<button data-i="${i}">×</button></div>`).join(''); $('fthumbs').querySelectorAll('button').forEach(b => b.onclick = () => { media.splice(+b.dataset.i, 1); thumbs(); }); };
  function edit(p) { editId = p.id; media = [...p.media]; $('ftitle').textContent = 'Editar publicação'; $('fcat').value = p.category; $('ftit').value = p.title; $('fbody').value = p.body || ''; $('ftit_en').value = p.title_en || ''; $('fbody_en').value = p.body_en || ''; $('fdate').value = p.event_date || ''; $('floc').value = p.location || ''; $('fpub').checked = p.published; thumbs(); document.querySelector('[data-t=posts]').click(); scrollTo(0, 0); }
  function clearForm() { editId = null; media = []; $('ftitle').textContent = 'Nova publicação'; ['ftit', 'fbody', 'ftit_en', 'fbody_en', 'fdate', 'floc', 'ffiles'].forEach(i => $(i).value = ''); $('fpub').checked = true; thumbs(); }
  $('fcancel').onclick = clearForm;
  const MB = n => (n / 1048576).toFixed(1) + ' MB', KB = n => Math.round(n / 1024) + ' KB';
  async function compressImage(file) { // fotos: máx. 1400 px, JPEG q78 · PNG/WebP (transparência): máx. 1000 px, WebP q88
    const t = file.type; if (!t.startsWith('image/') || t === 'image/gif' || t === 'image/svg+xml') return file;
    const alpha = t === 'image/png' || t === 'image/webp', maxW = alpha ? 1000 : 1400;
    try {
      const bmp = await createImageBitmap(file), k = Math.min(1, maxW / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, w, h); bmp.close && bmp.close();
      const blob = await new Promise(r => c.toBlob(r, alpha ? 'image/webp' : 'image/jpeg', alpha ? .88 : .78));
      if (!blob || blob.size >= file.size) return file;
      return new File([blob], file.name.replace(/\.[^.]+$/, '') + (blob.type === 'image/webp' ? '.webp' : '.jpg'), { type: blob.type });
    } catch (e) { return file; }
  }
  async function upload(file, onp) {
    let info = '';
    if (file.type.startsWith('video') && file.size > VID_MAX_MB * 1048576) throw new Error(`Vídeo com ${MB(file.size)}: o limite é ${VID_MAX_MB} MB para poupar os créditos. Reduza para 720p ou corte o vídeo antes de enviar.`);
    if (file.type.startsWith('image/')) { const o = file; file = await compressImage(file); if (file !== o) info = `(comprimida ${MB(o.size)} → ${KB(file.size)})`; }
    onp && onp(0, info);
    const { data: s, error } = await db.functions.invoke('cloudinary-sign');
    if (error || !s?.signature) throw new Error(s?.error || 'Falha ao assinar o upload. Verifique o segredo CLOUDINARY_API_SECRET no Supabase.');
    const fd = new FormData(); fd.append('file', file); fd.append('api_key', s.api_key); fd.append('timestamp', s.timestamp); fd.append('signature', s.signature); fd.append('folder', s.folder);
    const j = await new Promise((ok, no) => {
      const x = new XMLHttpRequest(); x.open('POST', `https://api.cloudinary.com/v1_1/${s.cloud_name}/auto/upload`);
      x.upload.onprogress = e => e.lengthComputable && onp && onp(Math.round(e.loaded / e.total * 100), info);
      x.onload = () => { try { ok(JSON.parse(x.responseText)); } catch (e) { no(new Error('Resposta inválida do Cloudinary')); } };
      x.onerror = () => no(new Error('Falha de rede no envio (verifique a ligação ou o tamanho do ficheiro)')); x.send(fd);
    });
    if (!j.secure_url) throw new Error(j.error?.message || 'Erro no Cloudinary');
    return { url: j.secure_url, type: j.resource_type === 'video' ? 'video' : 'image' };
  }
  $('fsave').onclick = async () => {
    if (!$('ftit').value.trim()) return note('fmsg', 'Escreva um título.', 'err');
    $('fsave').disabled = true; note('fmsg', 'A guardar…');
    try {
      const fl = [...$('ffiles').files];
      for (let i = 0; i < fl.length; i++) media.push(await upload(fl[i], (p, inf) => note('fmsg', `A enviar ficheiro ${i + 1} de ${fl.length}: ${p}% ${inf || ''}${fl[i].type.startsWith('video') ? ' (vídeos podem demorar)' : ''}`)));
      const row = { category: $('fcat').value, title: $('ftit').value.trim(), body: $('fbody').value, title_en: $('ftit_en').value.trim() || null, body_en: $('fbody_en').value || null, event_date: $('fdate').value || null, location: $('floc').value, published: $('fpub').checked, media };
      const { error } = editId ? await db.from('hp_posts').update(row).eq('id', editId) : await db.from('hp_posts').insert(row);
      if (error) throw error; clearForm(); note('fmsg', 'Guardado com sucesso ✅', 'ok'); loadPosts();
    } catch (e) { note('fmsg', 'Erro: ' + (e.message || e), 'err'); }
    $('fsave').disabled = false;
  };

  /* --- Site: redes sociais, foto, link e TODOS os textos (PT/EN) --- */
  let defs = {};
  const GN = { nav: 'Menu', 'v-inicio': 'Tela Início', 'v-sobre': 'Tela Sobre', 'v-servicos': 'Tela Serviços', 'v-portfolio': 'Tela Eventos', 'v-agendar': 'Tela Agendar', foot: 'Rodapé / Partilha' };
  async function loadSite() {
    await loadSettings(); const so = SET.social || {};
    $('s_ig').value = so.instagram ?? DEF_SOC.instagram; $('s_fb').value = so.facebook ?? DEF_SOC.facebook; $('s_li').value = so.linkedin ?? DEF_SOC.linkedin;
    $('s_url').value = SET.site_url || ''; $('s_open').href = siteBase(); $('s_img').src = SET.hero_image ? opt(SET.hero_image, 400) : 'helio.png';
    try {
      const doc = new DOMParser().parseFromString(await (await fetch('../index.html')).text(), 'text/html'); defs = {};
      doc.querySelectorAll('[data-t],[data-tp]').forEach(el => { const k = el.dataset.t || el.dataset.tp; if (defs[k]) return; defs[k] = { g: el.closest('.view')?.id || (el.closest('footer') ? 'foot' : 'nav'), pt: (el.dataset.t ? el.innerHTML : el.getAttribute('placeholder')).trim(), en: EN[k] ?? '' }; });
      Object.keys(EN).forEach(k => { if (!defs[k] && /^sh_/.test(k)) defs[k] = { g: 'foot', pt: { sh_h: 'Partilhar o site', sh_scan: 'Aponte a câmara do telemóvel para o código para abrir o site.', sh_copy: 'Copiar link', sh_more: 'Mais…', sh_dl: 'Descarregar QR', sh_btn: 'Partilhar' }[k] || '', en: EN[k] }; });
      renderTexts();
    } catch (e) { $('s_texts').innerHTML = '<p class="meta">Não foi possível carregar a lista de textos (abra o painel a partir do site publicado).</p>'; }
  }
  function renderTexts() {
    const ov = SET.texts || {}, groups = {}; Object.entries(defs).forEach(([k, d]) => (groups[d.g] ||= []).push([k, d]));
    $('s_texts').innerHTML = Object.keys(GN).filter(g => groups[g]).map(g => `<details class="tg"><summary>${GN[g]} <span class="badge">${groups[g].length}</span></summary>${groups[g].map(([k, d]) => `<div class="tf"><div class="meta">${esc(k)}</div><label>PT</label><textarea rows="2" data-k="${esc(k)}" data-l="pt">${esc(ov[k]?.pt ?? d.pt)}</textarea><label>EN</label><textarea rows="2" data-k="${esc(k)}" data-l="en">${esc(ov[k]?.en ?? d.en)}</textarea></div>`).join('')}</details>`).join('');
  }
  async function saveSite(msg) {
    const texts = {};
    $('s_texts').querySelectorAll('textarea').forEach(t => { const k = t.dataset.k, l = t.dataset.l, d = defs[k]; if (!d) return; if (t.value.trim() !== (d[l] || '').trim()) (texts[k] ||= {})[l] = t.value.trim(); });
    if ($('s_texts').children.length && Object.keys(defs).length) SET.texts = texts;
    SET.social = { instagram: $('s_ig').value.trim(), facebook: $('s_fb').value.trim(), linkedin: $('s_li').value.trim() };
    SET.site_url = $('s_url').value.trim();
    const { error } = await db.from('hp_settings').upsert({ id: 1, data: SET, updated_at: new Date().toISOString() });
    note('smsg', error ? 'Erro: ' + error.message : (msg || 'Alterações guardadas ✅ – já estão no site.'), error ? 'err' : 'ok'); initQR();
  }
  $('s_save').onclick = () => saveSite();
  $('s_clear').onclick = async () => { if (!confirm('Repor TODOS os textos originais do site?')) return; SET.texts = {}; renderTexts(); await saveSite('Textos repostos ✅'); };
  $('s_file').onchange = async () => {
    const f = $('s_file').files[0]; if (!f) return; note('smsg', 'A enviar foto…');
    try { const r = await upload(f, (p, inf) => note('smsg', 'A enviar foto: ' + p + '% ' + (inf || ''))); SET.hero_image = r.url; $('s_img').src = opt(r.url, 400); await saveSite('Foto atualizada ✅'); } catch (e) { note('smsg', 'Erro: ' + (e.message || e), 'err'); }
    $('s_file').value = '';
  };
  $('s_reset').onclick = async () => { SET.hero_image = ''; $('s_img').src = 'helio.png'; await saveSite('Foto original reposta ✅'); };

  /* --- QR code & partilha --- */
  const qO = () => ({ style: $('q_style').value, theme: $('q_theme').value, logo: $('q_logo').checked, caption: $('q_cap').checked });
  const qLink = () => (($('q_url').value.trim() || siteBase()) + $('q_dest').value);
  let qt; function drawQR() { clearTimeout(qt); qt = setTimeout(async () => { try { $('q_link').textContent = qLink(); $('q_err').textContent = ''; await qrDraw($('qcv'), qLink(), { ...qO(), size: 640 }); } catch (e) { $('q_err').textContent = e.message; } }, 120); }
  function initQR() { if (!$('q_url').value) $('q_url').value = siteBase(); drawQR(); }
  ['q_url', 'q_dest', 'q_style', 'q_theme', 'q_logo', 'q_cap'].forEach(i => { $(i).addEventListener('input', drawQR); $(i).addEventListener('change', drawQR); });
  $('q_save').onclick = async () => { $('s_url').value = $('q_url').value.trim(); await saveSite('Link guardado.'); note('q_msg', 'Link do site guardado nas Configurações ✅', 'ok'); };
  $('s_url').addEventListener('input', () => { $('s_open').href = $('s_url').value.trim() || siteBase(); });
  $('q_png').onclick = async () => download('hp-services-qr.png', await qrPNG(qLink(), qO()));
  $('q_svg').onclick = async () => download('hp-services-qr.svg', new Blob([await qrSVG(qLink(), qO())], { type: 'image/svg+xml' }));
  $('q_copy').onclick = async () => { await copyText(qLink()); note('q_msg', 'Link copiado ✅', 'ok'); };
  $('q_share').onclick = () => navigator.share ? navigator.share({ title: 'HP Services', url: qLink() }).catch(() => {}) : $('q_copy').click();

  /* --- Perfil --- */
  async function loadProfile() {
    const { data } = await db.from('hp_profile').select('*').eq('id', 1).single(); if (!data) return;
    $('pn').value = data.name; $('ph').value = data.headline; $('pb').value = data.bio; $('pt').value = data.phone || ''; $('pe').value = data.email || ''; $('pl').value = data.location || ''; $('ph_en').value = data.headline_en || ''; $('pb_en').value = data.bio_en || '';
  }
  $('psave').onclick = async () => {
    const { error } = await db.from('hp_profile').update({ name: $('pn').value, headline: $('ph').value, bio: $('pb').value, headline_en: $('ph_en').value || null, bio_en: $('pb_en').value || null, phone: $('pt').value, email: $('pe').value, location: $('pl').value, updated_at: new Date().toISOString() }).eq('id', 1);
    note('pmsg', error ? error.message : 'Perfil atualizado ✅', error ? 'err' : 'ok');
  };
}

document.body.dataset.page === 'admin' ? admin() : site();
