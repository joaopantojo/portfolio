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
  const PROJETOS = C.projetos.map((p, i) => ({ ...p, id: 'p' + (i + 1) + '-' + p.nome.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '') }));
  const url = u => /^https?:\/\//i.test(u) ? u : '';
  const etiquetas = v => v.map(e => `<li>${esc(e)}</li>`).join('');
  const linha = (a, b, c) => `<li><span>${esc(a)}</span><div><b>${esc(b)}</b>${esc(c)}</div></li>`;
  const vagaDe = e => linha(e.periodo, e.cargo, e.empresa);
  $('#nome').textContent = C.nome;
  $('#descricao').textContent = C.descricao;
  $('#frase').textContent = C.frase;
  $('#quem-sou').innerHTML = C.quemSou.map(t => `<p>${esc(t)}</p>`).join('');
  $('#areas').innerHTML = C.areas.map(a => `<li><b>${esc(a.titulo)}</b>${esc(a.texto)}</li>`).join('');
  $('#ia-titulo').textContent = C.iaTitulo;
  $('#ia-texto').textContent = C.iaTexto;
  $('#exp').innerHTML = C.experiencia.filter(e => !e.anterior).map(vagaDe).join('');
  $('#exp-ant').innerHTML = C.experiencia.filter(e => e.anterior).map(vagaDe).join('');
  $('#exp-mais').hidden = !C.experiencia.some(e => e.anterior);
  $('#form-lista').innerHTML = C.formacao.map(f => linha(f.periodo, f.curso, f.instituicao)).join('');
  $('#ferramentas').innerHTML = etiquetas(C.ferramentas);
  $('#idiomas').innerHTML = etiquetas(C.idiomas);
  const lin = C.linkedin.replace(/^https?:\/\/(www\.)?/i, '');
  $('#contatos').innerHTML = `<li>${esc(C.cidade)}</li><li><a href="mailto:${esc(C.email)}">${esc(C.email)}</a></li><li><a href="https://www.${esc(lin)}" target="_blank" rel="noopener">${esc(lin)}</a></li>`;

  /* ---------- Projetos ---------- */
  const tela = p => p.imagem
    ? `<div class="fone"><img src="${esc(p.imagem)}" alt="Tela do ${esc(p.nome)}"></div>`
    : p.conversa.length ? `<div class="fone chat"><b>${esc(p.nome)}</b>${p.conversa.map(([q, a, b]) => `<p class="${q === 'bot' ? 'bot' : 'eu'}"><small>${esc(a)}</small>${esc(b)}</p>`).join('')}<small class="nota">Nomes e valores fictícios</small></div>` : '';
  const bloco = (t, x) => x ? `<h4>${t}</h4><p>${esc(x)}</p>` : '';
  $('#hub').innerHTML = PROJETOS.map(p => `
    <article class="card${tela(p) ? '' : ' so-texto'}" id="${p.id}" style="--cor:${esc(p.cor)}">
      <div class="txt"><p class="meta">${esc(p.nome)} · ${esc(p.status)}</p><h3>${esc(p.gancho)}</h3>
      <p class="resumo">${esc(p.solucao)}</p>
      <ul class="tags">${etiquetas(p.etiquetas)}</ul>
      ${url(p.link) ? `<div class="acoes"><a class="btn" href="${esc(p.link)}" target="_blank" rel="noopener">Abrir o app</a></div>` : ''}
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