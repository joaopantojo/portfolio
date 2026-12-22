{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const root = document.documentElement;
  const PRATA = '#dfe3e8';
  const PALETA = [PRATA, '#3d4249', '#1b3469', '#63192f', '#124d3c', '#40286a'];
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  let cubo = null, vagaAtual = null;

  /* ---------- Conteúdo (vem de conteudo.js; no editor, vem do rascunho) ---------- */
  let C = CONTEUDO, parte = location.hash.slice(1);
  if (self !== top && name.startsWith('previa:')) { try { [C, parte] = JSON.parse(name.slice(7)); } catch (e) {} }
  C = completar(C);
  const PROJETOS = C.projetos.map((p, i) => ({ ...p, id: 'p' + (i + 1) + '-' + p.nome.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '') }));
  // Só aceita endereço de site; completa o https:// quando faltar
  const url = u => /^https?:\/\//i.test(u) ? u : /^[\w-]+(\.[\w-]+)+([\/?#:].*)?$/.test(u) ? 'https://' + u : '';
  const curto = u => u.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
  const botao = (u, t) => url(u) ? `<a class="btn" href="${esc(url(u))}" target="_blank" rel="noopener">${esc(t || curto(u))}</a>` : '';
  const etiquetas = v => v.map(e => `<li>${esc(e)}</li>`).join('');
  const paragrafos = v => v.map(t => `<p>${esc(t)}</p>`).join('');
  const partes = (v, sep) => v.split(sep).map(t => t.trim()).filter(Boolean);

  // Campos livres: cada parte da página pode ter quantos quiser
  const livre = (x, h) => {
    if (!x.valor.trim()) return '';
    if (x.tipo === 'Link') return botao(x.valor.trim(), x.titulo);
    const t = x.titulo ? `<${h}${h === 'h3' ? ' class="menor"' : ''}>${esc(x.titulo)}</${h}>` : '';
    if (x.tipo === 'Etiquetas') return t + `<ul class="tags">${etiquetas(partes(x.valor, ','))}</ul>`;
    if (x.tipo === 'Lista') return t + `<ul class="lista">${etiquetas(partes(x.valor, '\n'))}</ul>`;
    return t + paragrafos(partes(x.valor, /\n\s*\n/));
  };
  const livres = (v, h = 'h3') => v.map(x => livre(x, h)).join('');
  const por = (sel, html) => { const e = $(sel); e.innerHTML = html; e.hidden = !html; return !!html; };
  const texto = (sel, t) => { $(sel).textContent = t; $(sel).hidden = !t; };
  const linha = (a, b, c, x) => `<li><span>${esc(a)}</span><div><b>${esc(b)}</b>${esc(c)}${livres(x, 'h4')}</div></li>`;
  const vagaDe = e => linha(e.periodo, e.cargo, e.empresa, e.extras);
  const titulo = (k, tem) => $$(`[data-t="${k}"]`).forEach(e => { e.textContent = C.titulos[k]; e.hidden = !tem || !C.titulos[k]; });

  texto('#nome', C.nome); texto('#descricao', C.descricao); texto('#frase', C.frase);
  por('#quem-sou', paragrafos(C.quemSou));
  titulo('areas', por('#areas', C.areas.map(a => `<li><b>${esc(a.titulo)}</b>${esc(a.texto)}</li>`).join('')));
  texto('#ia-titulo', C.iaTitulo);
  por('#ia-texto', paragrafos(partes(C.iaTexto, /\n\s*\n/)));
  por('#exp', C.experiencia.filter(e => !e.anterior).map(vagaDe).join(''));
  $('#exp-mais').hidden = !por('#exp-ant', C.experiencia.filter(e => e.anterior).map(vagaDe).join(''));
  titulo('experiencia', C.experiencia.length);
  titulo('formacao', por('#form-lista', C.formacao.map(f => linha(f.periodo, f.curso, f.instituicao, f.extras)).join('')));
  titulo('ferramentas', por('#ferramentas', etiquetas(C.ferramentas)));
  titulo('idiomas', por('#idiomas', etiquetas(C.idiomas)));
  ['sobre', 'hub', 'projetos', 'curriculo', 'contato'].forEach(k => titulo(k, true));
  $$('[data-x]').forEach(e => { e.innerHTML = livres(C.extras[e.dataset.x]); });

  // Contatos: cada tipo vira o link certo no celular
  const contato = c => {
    const v = c.valor.trim(), n = v.replace(/\D/g, ''); if (!v) return '';
    const antes = r => r ? esc(r) + ': ' : '', a = (h, t, fora) => `<a href="${esc(h)}"${fora ? ' target="_blank" rel="noopener"' : ''}>${esc(t)}</a>`;
    if (c.tipo === 'E-mail') return antes(c.rotulo) + a('mailto:' + v, v);
    if (c.tipo === 'Telefone') return antes(c.rotulo) + a('tel:' + (v[0] === '+' ? '+' : '') + n, v);
    if (c.tipo === 'WhatsApp') return antes(c.rotulo || 'WhatsApp') + a('https://wa.me/' + (v[0] !== '+' && n.length < 12 ? '55' : '') + n, v, true);
    if (c.tipo === 'Link' && url(v)) return a(url(v), c.rotulo || curto(v), true);
    return antes(c.rotulo) + esc(v);
  };
  por('#contatos', C.contatos.map(contato).filter(Boolean).map(h => `<li>${h}</li>`).join(''));

  // Seções criadas no editor
  $('#secoes').innerHTML = C.secoes.map((x, i) => `<section id="secao-${i + 1}"><div class="w duas"><h2>${esc(x.titulo)}</h2><div class="corpo extras">${livres(x.extras)}</div></div></section>`).join('');

  // Partes escondidas no editor somem da página e do menu
  Object.entries({ sobre: 'sobre', hub: 'hub-projetos', ia: 'ia', projetos: 'projetos', curriculo: 'curriculo', contato: 'contato' }).forEach(([k, id]) => {
    $('#' + id).hidden = !C.mostrar[k];
    const l = $(`header a[href="#${id}"]`); if (l && !C.mostrar[k]) l.hidden = true;
  });

  /* ---------- Projetos ---------- */
  const tela = p => p.imagem
    ? `<div class="fone"><img src="${esc(p.imagem)}" alt="Tela do ${esc(p.nome)}"></div>`
    : p.conversa.length ? `<div class="fone chat"><b>${esc(p.nome)}</b>${p.conversa.map(([q, a, b]) => `<p class="${q === 'bot' ? 'bot' : 'eu'}"><small>${esc(a)}</small>${esc(b)}</p>`).join('')}<small class="nota">Nomes e valores fictícios</small></div>` : '';
  const bloco = (t, x) => x ? `<h4>${t}</h4><p>${esc(x)}</p>` : '';
  $('#hub').innerHTML = PROJETOS.map(p => `
    <article class="card${tela(p) ? '' : ' so-texto'}" id="${p.id}" style="--cor:${esc(p.cor)}">
      <div class="txt"><p class="meta">${[p.nome, p.status].filter(Boolean).map(esc).join(' · ')}</p><h3>${esc(p.gancho)}</h3>
      <p class="resumo">${esc(p.solucao)}</p>
      <ul class="tags">${etiquetas(p.etiquetas)}</ul>
      ${livres(p.extras.filter(x => x.tipo !== 'Link'), 'h4')}
      <div class="acoes">${botao(p.link, p.textoBotao)}${livres(p.extras.filter(x => x.tipo === 'Link'))}</div>
      ${p.problema || p.ia ? `<details><summary>Ver como foi feito</summary>${bloco('O problema', p.problema)}${bloco('O papel da IA', p.ia)}</details>` : ''}</div>
      ${tela(p)}
    </article>`).join('');
  /* ---------- Tema ---------- */
  const tema = v => { root.dataset.theme = v; $('#tema').textContent = v === 'dark' ? 'Modo claro' : 'Modo escuro'; };
  let salvo = null; try { salvo = localStorage.getItem('tema-escolhido'); } catch (e) {}
  tema(salvo === 'light' ? 'light' : 'dark');
  $('#tema').addEventListener('click', () => { const v = root.dataset.theme === 'dark' ? 'light' : 'dark'; tema(v); try { localStorage.setItem('tema-escolhido', v); } catch (e) {} });

  /* ---------- Hub em fileiras ---------- */
  $('#fileiras').innerHTML = PROJETOS.map(p => `
    <li><a href="#${p.id}" style="--cor:${esc(p.cor)}">
      <div class="mini">${p.imagem ? `<img src="${esc(p.imagem)}" alt="">` : p.conversa.length ? p.conversa.slice(0, 2).map(c => `<i>${esc(c[2].split(':')[0])}</i>`).join('') : `<strong>${esc(p.nome.slice(0, 1))}</strong>`}</div>
      <span><b>${esc(p.nome)}</b><small>${esc(p.resumo)}</small></span><em>${esc(p.status)}</em>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
    </a></li>`).join('');
  // O conteúdo é montado aqui, então a âncora do endereço só funciona agora
  if (parte) { const el = document.getElementById(parte); if (el) scrollTo(0, el.getBoundingClientRect().top + scrollY); }
  /* ---------- Cubo ---------- */
  const cv = $('#cubo'), TAM = 360;
  try { cubo = criarCubo(cv, TAM, semMovimento); } catch (e) { cv.hidden = true; }
  if (cubo) {
    // Flutua como em gravidade baixa: segue com atraso, estica no movimento e volta devagar
    let cor = 0, drag = null, last = performance.now(), escala = 0, t = 0, cx = 0, cy = 0;
    const des = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, alvo = { x: 0, y: 0 }, mouse = { x: -9999, y: -9999 };
    const toque = () => { cor = (cor + 1) % PALETA.length; cubo.girarCamada(); cubo.cor(root.dataset.theme === 'dark' && cor === 1 ? '#7a828c' : PALETA[cor]); };
    const noNome = $('.topo .vaga'), noCanto = $('.canto');
    // Ao lado do nome; quando o nome sai da tela, vai para o canto e acompanha a leitura
    const vagaAtiva = () => {
      return noNome.getBoundingClientRect().bottom > 90 ? noNome : noCanto;
    };
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; } });
    cv.addEventListener('mousedown', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX - des.x, y: e.clientY - des.y, ox: e.clientX, oy: e.clientY, lx: e.clientX, ly: e.clientY, far: 0 }; alvo.x = des.x; alvo.y = des.y; });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      cubo.arrastar(e.clientX - drag.lx, e.clientY - drag.ly); drag.lx = e.clientX; drag.ly = e.clientY;
      drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.ox, e.clientY - drag.oy));
      alvo.x = e.clientX - drag.x; alvo.y = e.clientY - drag.y;
    });
    const fim = e => { if (!drag) return; if (e.type === 'pointerup' && drag.far < 6) toque(); drag = null; alvo.x = alvo.y = 0; };
    cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);
    cv.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toque(); } });

    const quadro = now => {
      requestAnimationFrame(quadro);
      const dt = Math.min(.033, (now - last) / 1000); last = now; t += dt;
      const vaga = vagaAtiva(), b = vaga.getBoundingClientRect(), nx = b.left + b.width / 2, ny = b.top + b.height / 2;
      if (vaga !== vagaAtual) {
        if (vagaAtual && !semMovimento) { des.x += cx - nx; des.y += Math.max(-innerHeight, Math.min(innerHeight, cy - ny)); }
        else { des.x = des.y = 0; escala = b.width; }
        if (vagaAtual) { cubo.cor(PRATA); cor = 0; }
        vagaAtual = vaga;
      } else if (!semMovimento && !drag) {
        // Na rolagem, o cubo fica um pouco para trás e depois alcança a página
        const atraso = des.y - (ny - cy) * .22;
        if (Math.abs(atraso) < 60 || Math.abs(atraso) < Math.abs(des.y)) des.y = atraso;
      }
      cx = nx; cy = ny;
      let ax = alvo.x, ay = alvo.y;
      if (!drag && !semMovimento) {
        const dx = mouse.x - nx, dy = mouse.y - ny, d = Math.hypot(dx, dy) || 1, puxa = Math.max(0, 1 - d / (b.width * 2)) * b.width * .1;
        ax += dx / d * puxa + Math.sin(t * .55) * b.width * .025;
        ay += dy / d * puxa + Math.sin(t * .8) * b.width * .045;
      }
      const k = semMovimento ? 200 : drag ? 55 : 9, c = semMovimento ? 28 : drag ? 11 : 4.2;
      vel.x += ((ax - des.x) * k - vel.x * c) * dt; des.x += vel.x * dt;
      vel.y += ((ay - des.y) * k - vel.y * c) * dt; des.y += vel.y * dt;
      escala += (b.width - escala) * (semMovimento ? 1 : 1 - Math.exp(-dt * 2.5));
      const X = cx + des.x, Y = cy + des.y, rap = Math.hypot(vel.x, vel.y);
      const est = semMovimento ? 0 : Math.min(.16, rap / 5000), ang = Math.atan2(vel.y, vel.x), E = escala / TAM;
      cv.style.transform = `translate(${X - TAM / 2}px,${Y - TAM / 2}px) rotate(${ang}rad) scale(${E * (1 + est)},${E * (1 - est * .7)}) rotate(${-ang}rad)`;
      if (Y > -escala && Y < innerHeight + escala) cubo.quadro(dt, !!drag);
    };
    requestAnimationFrame(quadro);
  }
}