/* HP Services – site público + painel admin (um único ficheiro) */
const HP = { URL: 'https://qgysdvikheabozirwvog.supabase.co', KEY: 'sb_publishable_QknAPml3FpLbLR4TfDhFaQ_Lb80h6gG', ADMIN_DOMAIN: '@hpservices.app', ADMIN_PATH: 'assets/admin.html' };
const db = window.supabase ? supabase.createClient(HP.URL, HP.KEY) : null;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const opt = (u, w = 800) => u.includes('/upload/') ? u.replace('/upload/', '/upload/f_auto,q_auto,w_' + w + '/') : u;
const note = (id, m, c = '') => { $(id).innerHTML = `<div class="msg ${c}">${esc(m)}</div>`; };
const fdate = d => new Date(d + 'T00:00').toLocaleDateString('pt-PT');
const flag = cc => cc && cc.length === 2 ? String.fromCodePoint(...[...cc.toUpperCase()].map(c => 127397 + c.charCodeAt())) : '🌐';
const CATS = { evento: 'Eventos', trabalho: 'Trabalhos', servico: 'Serviços', noticia: 'Novidades' };

/* ================= IDIOMAS (PT padrão no HTML · EN aqui) ================= */
const EN = {
  n_home:'Home', n_about:'About', n_svc:'Services', n_ev:'Events', n_book:'Book',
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
  c_all:'All', c_evento:'Events', c_trabalho:'Work', c_servico:'Services', c_noticia:'News', d_loading:'Loading…', d_soon:'New content coming soon.',
  d_fill:'Please fill in name, phone, service and date.', d_send:'Sending…', d_fail:'Could not send. Please try again or contact us on social media.', d_ok:'Request sent, {n}! We will contact you to confirm.'
};
const PTD = { c_all:'Todos', c_evento:'Eventos', c_trabalho:'Trabalhos', c_servico:'Serviços', c_noticia:'Novidades', d_loading:'A carregar…', d_soon:'Em breve novos conteúdos.',
  d_fill:'Preencha nome, telefone, serviço e data.', d_send:'A enviar…', d_fail:'Não foi possível enviar. Tente novamente ou contacte-nos nas redes sociais.', d_ok:'Pedido enviado, {n}! Vamos entrar em contacto para confirmar.' };
const DEF_HEAD = 'Tradutor · Professor de Inglês · Intérprete';

/* ================= SITE PÚBLICO (telas por hash: #inicio #sobre #servicos #portfolio #agendar) ================= */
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
    $('posts').innerHTML = list.length ? list.map(p => `<article class="card">
      ${p.media?.length ? `<div class="media">${p.media.slice(0, 4).map(m => m.type === 'video' ? `<video src="${esc(m.url)}" controls preload="metadata"></video>` : `<img loading="lazy" src="${esc(opt(m.url))}" data-full="${esc(opt(m.url, 1600))}" alt="">`).join('')}</div>` : ''}
      <div class="b"><span class="tag">${esc(T('c_' + p.category))}</span><h3>${esc(L(p, 'title'))}</h3>
      <div class="meta">${p.event_date ? fd(p.event_date) : ''}${p.location ? ' · 📍 ' + esc(p.location) : ''}</div><p>${esc(L(p, 'body'))}</p></div></article>`).join('') : `<p class="empty">${T('d_soon')}</p>`;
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
    document.querySelectorAll('[data-t]').forEach(el => { if (el.dataset.pt === undefined) el.dataset.pt = el.innerHTML; el.innerHTML = lang === 'en' && EN[el.dataset.t] ? EN[el.dataset.t] : el.dataset.pt; });
    document.querySelectorAll('[data-tp]').forEach(el => { if (el.dataset.pt === undefined) el.dataset.pt = el.placeholder; el.placeholder = lang === 'en' ? EN[el.dataset.tp] : el.dataset.pt; });
    $('lang').textContent = lang === 'en' ? 'PT' : 'EN'; document.documentElement.lang = lang;
    applyProfile(); render(); renderAgenda();
  }
  $('lang').onclick = () => { lang = lang === 'en' ? 'pt' : 'en'; try { localStorage.setItem('hp_lang', lang); } catch (e) {} applyLang(); };

  function go() {
    let v = (location.hash || '#inicio').slice(1); if (!VIEWS.includes(v)) v = 'inicio';
    VIEWS.forEach(x => $('v-' + x).hidden = x !== v);
    document.querySelectorAll('#menu a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + v));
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

  applyLang(); go();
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
    loadDash(); loadPosts(); loadProfile(); await loadBookings(); live();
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
    ['dash', 'book', 'posts', 'prof'].forEach(t => $(t).style.display = t === b.dataset.t ? 'block' : 'none');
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
  const thumbs = () => { $('fthumbs').innerHTML = media.map((m, i) => `<div>${m.type === 'video' ? `<video src="${esc(m.url)}"></video>` : `<img src="${esc(m.url)}">`}<button data-i="${i}">×</button></div>`).join(''); $('fthumbs').querySelectorAll('button').forEach(b => b.onclick = () => { media.splice(+b.dataset.i, 1); thumbs(); }); };
  function edit(p) { editId = p.id; media = [...p.media]; $('ftitle').textContent = 'Editar publicação'; $('fcat').value = p.category; $('ftit').value = p.title; $('fbody').value = p.body || ''; $('ftit_en').value = p.title_en || ''; $('fbody_en').value = p.body_en || ''; $('fdate').value = p.event_date || ''; $('floc').value = p.location || ''; $('fpub').checked = p.published; thumbs(); document.querySelector('[data-t=posts]').click(); scrollTo(0, 0); }
  function clearForm() { editId = null; media = []; $('ftitle').textContent = 'Nova publicação'; ['ftit', 'fbody', 'ftit_en', 'fbody_en', 'fdate', 'floc', 'ffiles'].forEach(i => $(i).value = ''); $('fpub').checked = true; thumbs(); }
  $('fcancel').onclick = clearForm;
  async function upload(file) {
    const { data: s, error } = await db.functions.invoke('cloudinary-sign');
    if (error || !s?.signature) throw new Error(s?.error || 'Falha ao assinar o upload. Verifique o segredo CLOUDINARY_API_SECRET no Supabase.');
    const fd = new FormData(); fd.append('file', file); fd.append('api_key', s.api_key); fd.append('timestamp', s.timestamp); fd.append('signature', s.signature); fd.append('folder', s.folder);
    const j = await (await fetch(`https://api.cloudinary.com/v1_1/${s.cloud_name}/auto/upload`, { method: 'POST', body: fd })).json();
    if (!j.secure_url) throw new Error(j.error?.message || 'Erro no Cloudinary');
    return { url: j.secure_url, type: j.resource_type === 'video' ? 'video' : 'image' };
  }
  $('fsave').onclick = async () => {
    if (!$('ftit').value.trim()) return note('fmsg', 'Escreva um título.', 'err');
    $('fsave').disabled = true; note('fmsg', 'A guardar…');
    try {
      for (const f of $('ffiles').files) media.push(await upload(f));
      const row = { category: $('fcat').value, title: $('ftit').value.trim(), body: $('fbody').value, title_en: $('ftit_en').value.trim() || null, body_en: $('fbody_en').value || null, event_date: $('fdate').value || null, location: $('floc').value, published: $('fpub').checked, media };
      const { error } = editId ? await db.from('hp_posts').update(row).eq('id', editId) : await db.from('hp_posts').insert(row);
      if (error) throw error; clearForm(); note('fmsg', 'Guardado com sucesso ✅', 'ok'); loadPosts();
    } catch (e) { note('fmsg', 'Erro: ' + (e.message || e), 'err'); }
    $('fsave').disabled = false;
  };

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
