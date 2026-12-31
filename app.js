/* FRAME — Produtora Audiovisual (Site Oficial)
 * 1. Abertura, menu e timecode sincronizado à rolagem
 * 2. Fundo animado da timeline do Adobe Premiere Pro (grafite + amarelo #FBB901) no Header e no Fecho
 * 3. Revelações e títulos letra por letra
 * 4. Trocador no topo (Aftermovies & Eventos com FX30 / Comerciais & Marcas com Lente Cinema)
 * 5. Viagem do equipamento do topo até a seção de apresentação
 * 6. Carrossel cinematográfico de frames reais + lightbox
 * 7. Cena presa curta "Na Ilha" com timecode e rotação da FX30
 */
(() => {
  "use strict";

  const raiz = document.documentElement;
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const faixa = (v, a, b) => limitar((v - a) / (b - a), 0, 1);
  const suave = (t) => t * t * (3 - 2 * t);

  const formatTC = (seg) => {
    const totalFrames = Math.max(0, Math.floor(seg * 24));
    const ff = totalFrames % 24;
    const totalSec = Math.floor(totalFrames / 24);
    const ss = totalSec % 60;
    const mm = Math.floor(totalSec / 60) % 60;
    const hh = Math.floor(totalSec / 3600);
    const p = (n) => String(n).padStart(2, "0");
    return `${p(hh)}:${p(mm)}:${p(ss)}:${p(ff)}`;
  };

  /* ---------- 1. abertura, menu e HUD de timecode ---------- */
  let abriu = false;
  const abrir = () => { if (!abriu) { abriu = true; raiz.classList.add("pronto"); } };
  if (reduzido) abrir();
  else {
    const primeiro = $(".viajante .produto.ativo");
    if (primeiro && !primeiro.complete) primeiro.addEventListener("load", () => setTimeout(abrir, 220), { once: true });
    else setTimeout(abrir, 220);
    setTimeout(abrir, 1600);
  }

  const menu = $(".menu");
  const tcHud = $("#tc-hud");
  const aoRolarMenu = () => {
    if (menu) menu.classList.toggle("rolou", scrollY > 40);
    if (tcHud) {
      const maxS = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      tcHud.textContent = formatTC((scrollY / maxS) * 90);
    }
  };
  addEventListener("scroll", aoRolarMenu, { passive: true });
  aoRolarMenu();

  /* ---------- 2. fundo animado simulando a timeline do Premiere Pro (Header + Fecho, somente grafite e amarelo #FBB901) ---------- */
  const tlCanvases = $$("[data-timeline-bg]");
  if (tlCanvases.length) {
    const tracks = [
      { id: "V4", type: "fx", clips: [{ s: 0.08, w: 0.22, lbl: "GRADE_FRAME_LUT" }, { s: 0.44, w: 0.34, lbl: "ADJ_CINEMA_GOLD" }, { s: 0.84, w: 0.20, lbl: "TRANS_CUT" }] },
      { id: "V3", type: "v",  clips: [{ s: 0.02, w: 0.16, lbl: "FX30_BROLL_04.MXF" }, { s: 0.26, w: 0.28, lbl: "FX30_EVENT_60P.MXF" }, { s: 0.62, w: 0.24, lbl: "PRIME_50MM_CLOSE" }] },
      { id: "V2", type: "v",  clips: [{ s: 0.12, w: 0.32, lbl: "FX30_A001_4K10B.MXF" }, { s: 0.49, w: 0.22, lbl: "FX30_A002_CUT.MXF" }, { s: 0.76, w: 0.26, lbl: "FX30_A003_WIDE.MXF" }] },
      { id: "V1", type: "v1", clips: [{ s: 0.00, w: 0.46, lbl: "SEQ_MASTER_FRAME_24FPS" }, { s: 0.47, w: 0.36, lbl: "SEQ_HERO_CUT_02" }, { s: 0.84, w: 0.24, lbl: "SEQ_OUTRO" }] },
      { id: "A1", type: "a",  clips: [{ s: 0.00, w: 0.56, lbl: "MASTER_TRACK_WAV" }, { s: 0.57, w: 0.46, lbl: "DROP_BEAT_MIX.WAV" }] },
      { id: "A2", type: "a",  clips: [{ s: 0.06, w: 0.28, lbl: "XLR_SHOTGUN_AMB.WAV" }, { s: 0.40, w: 0.34, lbl: "SFX_RISER_WHOOSH.WAV" }, { s: 0.78, w: 0.22, lbl: "HIT_SUB_IMPACT" }] },
      { id: "A3", type: "a",  clips: [{ s: 0.18, w: 0.42, lbl: "AMBIENCE_STEREO" }, { s: 0.64, w: 0.32, lbl: "FOLEY_SHUTTER_FX" }] },
    ];

    const wave = new Float32Array(320);
    for (let i = 0; i < wave.length; i++) {
      wave[i] = 0.2 + 0.8 * Math.abs(Math.sin(i * 0.47) * Math.cos(i * 0.19) + Math.sin(i * 1.13) * 0.35);
    }

    const instances = tlCanvases.map((canvas, idx) => ({
      canvas,
      ctx: canvas.getContext("2d"),
      cw: 0,
      ch: 0,
      phase: idx * 0.33,
    }));

    const resizeAll = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      instances.forEach((inst) => {
        inst.cw = inst.canvas.clientWidth || innerWidth;
        inst.ch = inst.canvas.clientHeight || innerHeight;
        inst.canvas.width = Math.round(inst.cw * dpr);
        inst.canvas.height = Math.round(inst.ch * dpr);
        inst.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      });
    };
    resizeAll();
    addEventListener("resize", resizeAll);

    let scrollShift = 0;
    addEventListener("scroll", () => { scrollShift = scrollY * 0.42; }, { passive: true });

    function renderInstance(inst, now) {
      const { ctx, cw, ch, phase } = inst;
      if (!ctx || !cw || !ch) return;
      ctx.clearRect(0, 0, cw, ch);

      const headerW = cw > 760 ? 72 : 42;
      const topRulerY = Math.round(ch * 0.12);
      const trackGap = 6;
      const usableH = ch * 0.76;
      const trackH = Math.max(30, Math.floor((usableH - trackGap * tracks.length) / tracks.length));

      // Painel esquerdo (Track Headers)
      ctx.fillStyle = "rgba(18, 19, 24, 0.88)";
      ctx.fillRect(0, topRulerY, headerW, usableH + 16);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.beginPath();
      ctx.moveTo(headerW, topRulerY);
      ctx.lineTo(headerW, topRulerY + usableH + 16);
      ctx.stroke();

      // Régua superior de timecode
      ctx.fillStyle = "rgba(22, 23, 28, 0.92)";
      ctx.fillRect(0, topRulerY - 26, cw, 26);
      ctx.strokeStyle = "rgba(251, 185, 1, 0.22)";
      ctx.fillStyle = "rgba(255, 255, 255, 0.46)";
      ctx.font = "600 10px 'JetBrains Mono', monospace";
      const tickStep = cw > 760 ? 96 : 68;
      const panPx = ((now * 0.014) + scrollShift + phase * 180) % tickStep;
      for (let x = headerW - panPx; x < cw; x += tickStep) {
        if (x < headerW) continue;
        ctx.beginPath();
        ctx.moveTo(x, topRulerY - 8);
        ctx.lineTo(x, topRulerY);
        ctx.stroke();
        for (let st = 1; st < 4; st++) {
          const sx = x + (tickStep / 4) * st;
          if (sx < cw) {
            ctx.beginPath();
            ctx.moveTo(sx, topRulerY - 4);
            ctx.lineTo(sx, topRulerY);
            ctx.stroke();
          }
        }
        const sec = Math.floor((x - headerW + panPx) / 28);
        ctx.fillText(formatTC(sec), x + 4, topRulerY - 12);
      }

      const contentW = cw - headerW;
      const drift = ((now * 0.000018) + scrollShift * 0.00011 + phase) % 1;

      tracks.forEach((tr, idx) => {
        const y = topRulerY + 8 + idx * (trackH + trackGap);
        if (idx === 4) {
          ctx.fillStyle = "rgba(251, 185, 1, 0.22)";
          ctx.fillRect(0, y - 4, cw, 1.5);
        }

        ctx.fillStyle = idx % 2 ? "rgba(255, 255, 255, 0.024)" : "rgba(255, 255, 255, 0.01)";
        ctx.fillRect(headerW, y, contentW, trackH);

        // Etiqueta da faixa em amarelo / cinza quente (sem azul ou verde)
        ctx.fillStyle = tr.type === "fx" || tr.type === "v1" ? "#FBB901" : "rgba(255, 255, 255, 0.56)";
        ctx.font = "700 11px 'JetBrains Mono', monospace";
        ctx.fillText(tr.id, 14, y + trackH * 0.58);
        if (cw > 760) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
          ctx.fillRect(42, y + trackH * 0.35, 10, 10);
        }

        tr.clips.forEach((c, ci) => {
          for (let wrap = -1; wrap <= 1; wrap++) {
            const x = headerW + ((c.s - drift + wrap) * contentW);
            const w = c.w * contentW - 4;
            if (x + w < headerW || x > cw) continue;
            const cx = Math.max(headerW, x);
            const cwClip = Math.min(cw, x + w) - cx;
            if (cwClip < 8) continue;

            // Paleta estrita grafite + amarelo FRAME (#FBB901)
            let fill = "rgba(44, 46, 54, 0.62)";
            let border = "rgba(255, 255, 255, 0.22)";
            if (tr.type === "a") {
              fill = "rgba(180, 130, 10, 0.28)";
              border = "rgba(251, 185, 1, 0.48)";
            } else if (tr.type === "fx") {
              fill = "rgba(251, 185, 1, 0.22)";
              border = "rgba(251, 185, 1, 0.62)";
            } else if (tr.type === "v1") {
              fill = "rgba(58, 52, 34, 0.66)";
              border = "rgba(251, 185, 1, 0.44)";
            }

            ctx.fillStyle = fill;
            ctx.fillRect(cx, y + 2, cwClip, trackH - 4);
            ctx.strokeStyle = border;
            ctx.lineWidth = 1;
            ctx.strokeRect(cx + 0.5, y + 2.5, cwClip - 1, trackH - 5);

            ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
            ctx.fillRect(cx, y + 2, cwClip, 13);
            if (cwClip > 64) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(cx + 4, y + 2, cwClip - 8, 14);
              ctx.clip();
              ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
              ctx.font = "600 9.5px 'JetBrains Mono', monospace";
              ctx.fillText(c.lbl, cx + 6, y + 12);
              ctx.restore();
            }

            // Onda de áudio em amarelo/âmbar FRAME
            if (tr.type === "a") {
              ctx.fillStyle = "rgba(251, 185, 1, 0.52)";
              const midY = y + trackH - 5;
              const maxAmp = Math.max(8, trackH - 20);
              for (let bx = cx + 2; bx < cx + cwClip - 2; bx += 3) {
                const wi = Math.abs(Math.floor((bx - x) * 0.35 + idx * 31 + ci * 17)) % wave.length;
                const amp = wave[wi] * maxAmp;
                ctx.fillRect(bx, midY - amp, 2, amp);
              }
            }

            // Miniaturas de quadros na V1
            if (tr.type === "v1" && trackH > 38) {
              const thumbW = 46;
              for (let tx = cx + 4; tx + thumbW < cx + cwClip - 4; tx += thumbW + 4) {
                ctx.fillStyle = "rgba(10, 11, 14, 0.58)";
                ctx.fillRect(tx, y + 17, thumbW, trackH - 22);
                ctx.fillStyle = (Math.floor(tx / 50) % 3 === 0) ? "#FBB901" : "rgba(255,255,255,0.14)";
                ctx.globalAlpha = 0.28;
                ctx.fillRect(tx + 4, y + 22, thumbW - 8, Math.max(4, trackH - 34));
                ctx.globalAlpha = 1;
              }
            }
          }
        });
      });

      // Playhead em amarelo FRAME
      const playhead = reduzido ? 0.34 : (0.14 + ((now * 0.000045) + scrollShift * 0.00024 + phase) % 0.78);
      const px = headerW + playhead * contentW;
      ctx.fillStyle = "#FBB901";
      ctx.beginPath();
      ctx.moveTo(px - 7, topRulerY - 14);
      ctx.lineTo(px + 7, topRulerY - 14);
      ctx.lineTo(px + 7, topRulerY - 6);
      ctx.lineTo(px, topRulerY);
      ctx.lineTo(px - 7, topRulerY - 6);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#FBB901";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, topRulerY);
      ctx.lineTo(px, topRulerY + usableH + 16);
      ctx.stroke();
    }

    function loop(now) {
      instances.forEach((inst) => {
        const r = inst.canvas.getBoundingClientRect();
        if (r.bottom >= -100 && r.top <= innerHeight + 100) renderInstance(inst, now);
      });
      if (!reduzido) requestAnimationFrame(loop);
    }

    if (reduzido) instances.forEach((inst) => renderInstance(inst, 1200));
    else requestAnimationFrame(loop);
  }

  /* ---------- 3. revelações e títulos letra por letra ---------- */
  $$("[data-revela][data-atraso]").forEach((el) => { el.style.transitionDelay = el.dataset.atraso + "ms"; });
  if (!reduzido) {
    $$("[data-letras]").forEach((el) => {
      el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
      let i = 0;
      const quebrar = (no) => {
        [...no.childNodes].forEach((filho) => {
          if (filho.nodeType === 3) {
            const frag = document.createDocumentFragment();
            filho.textContent.split(/(\s+)/).forEach((pedaco) => {
              if (!pedaco) return;
              if (/^\s+$/.test(pedaco)) { frag.append(" "); return; }
              const palavra = document.createElement("span");
              palavra.className = "p";
              palavra.setAttribute("aria-hidden", "true");
              [...pedaco].forEach((ch) => {
                const l = document.createElement("span");
                l.className = "l";
                l.style.setProperty("--i", i++);
                l.textContent = ch;
                palavra.append(l);
              });
              frag.append(palavra);
            });
            filho.replaceWith(frag);
          } else if (filho.nodeType === 1) quebrar(filho);
        });
      };
      quebrar(el);
    });
  }
  const alvosRevela = $$("[data-revela], [data-letras]");
  if (reduzido || !("IntersectionObserver" in window)) alvosRevela.forEach((el) => el.classList.add("visto"));
  else {
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visto"); obs.unobserve(e.target); } });
    }, { threshold: 0.2, rootMargin: "0px 0px -6% 0px" });
    alvosRevela.forEach((el) => obs.observe(el));
  }

  /* ---------- 4. trocador do topo (2 opções mantendo o amarelo da marca) ---------- */
  const topo = $("#topo");
  const botoesVariante = $$(".trocador button");
  let automatico = null;

  function trocarVariante(v) {
    if (!topo || topo.dataset.variante === v) return;
    const anterior = topo.dataset.variante;
    $$(`.viajante .produto[data-v="${anterior}"]`).forEach((el) => {
      el.classList.add("saindo");
      setTimeout(() => el.classList.remove("saindo"), 740);
    });
    topo.dataset.variante = v;
    $$("[data-v]").forEach((el) => { if (!el.matches(".trocador button")) el.classList.toggle("ativo", el.dataset.v === v); });
    botoesVariante.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
  }

  function pararAutomatico() { clearInterval(automatico); automatico = null; }
  botoesVariante.forEach((b) => b.addEventListener("click", () => { pararAutomatico(); trocarVariante(b.dataset.v); }));
  if (!reduzido && botoesVariante.length > 1) {
    setTimeout(() => {
      automatico = setInterval(() => {
        if (scrollY > 60 || document.hidden) return;
        const ordem = botoesVariante.map((b) => b.dataset.v);
        trocarVariante(ordem[(ordem.indexOf(topo.dataset.variante) + 1) % ordem.length]);
      }, 4800);
    }, 3000);
  }

  if (topo && !reduzido && matchMedia("(pointer: fine)").matches) {
    topo.addEventListener("pointermove", (e) => {
      const r = topo.getBoundingClientRect();
      topo.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      topo.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    }, { passive: true });
  }

  /* ---------- 5. viagem do equipamento (FX30 / Lente) do topo -> apresentação ---------- */
  const viajante = $("#viajante");
  const vaga = $("#vaga");
  const parada1 = $("#parada-1");
  const telaGrande = matchMedia("(min-width: 761px)");
  let medir = () => {};

  if (viajante && vaga && parada1 && !reduzido) {
    const posicao = (el) => {
      let x = 0, y = 0, n = el;
      while (n) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      return { cx: x + el.offsetWidth / 2, by: y + el.offsetHeight, w: el.offsetWidth, h: el.offsetHeight };
    };
    let pontos = null;

    const mover = () => {
      if (!pontos) return;
      const y = scrollY;
      const [a, b] = pontos;
      const chegou = y >= b.rolagem;
      parada1.classList.toggle("chegou", chegou);
      viajante.style.opacity = chegou ? "0" : "1";
      if (chegou) return;
      const t = faixa(y, a.rolagem, b.rolagem), s = suave(t);
      const cx = mix(a.cx, b.cx, s), by = mix(a.by, b.by, t), w = mix(a.w, b.w, s);
      const giro = Math.sin(t * Math.PI) * -14;
      viajante.style.transform = `translate(${(cx - a.cx).toFixed(1)}px, ${(by - a.by).toFixed(1)}px) rotate(${giro.toFixed(2)}deg) scale(${(w / a.w).toFixed(4)})`;
    };

    medir = () => {
      if (!telaGrande.matches) {
        raiz.classList.remove("viagem");
        viajante.style.transform = "";
        viajante.style.opacity = "";
        parada1.classList.remove("chegou");
        pontos = null;
        return;
      }
      raiz.classList.add("viagem");
      viajante.style.transform = "";
      const p0 = posicao(vaga);
      const p1 = posicao(parada1);
      p0.rolagem = 0;
      p1.rolagem = Math.max(220, p1.by - p1.h / 2 - innerHeight / 2);
      pontos = [p0, p1];
      mover();
    };

    let pedido = false;
    addEventListener("scroll", () => {
      if (pedido) return;
      pedido = true;
      requestAnimationFrame(() => { pedido = false; mover(); });
    }, { passive: true });
    addEventListener("resize", () => medir());
    addEventListener("load", () => medir());
    if (document.fonts?.ready) document.fonts.ready.then(() => medir());
    $$("img").forEach((img) => { if (!img.complete) img.addEventListener("load", () => medir(), { once: true }); });
    medir();
  }

  /* ---------- 6. carrossel cinematográfico de frames reais + lightbox ---------- */
  const slides = [
    {
      img: "img/frame-1.jpg",
      alt: "Frame de aftermovie de evento — momento de celebração captado pela FRAME",
      titulo: "CELEBRAÇÃO & RITMO",
      sub: "Aftermovies & Eventos · FRAME",
    },
    {
      img: "img/frame-2.jpg",
      alt: "Frame cinematográfico — retrato iluminado captado pela FRAME",
      titulo: "LUZ & EMOÇÃO",
      sub: "Filme Cinematográfico · FRAME",
    },
  ];

  let idxAtual = 0;
  const principal = $("#carrossel-principal");
  const slideImg = $("#slide-img");
  const slideTitulo = $("#slide-titulo");
  const slideSub = $("#slide-sub");
  const peekEsq = $("#peek-esq img");
  const peekDir = $("#peek-dir img");
  const dots = $$(".car-dot");
  const contador = $("#car-contador");

  function renderSlide(novoIdx) {
    idxAtual = (novoIdx + slides.length) % slides.length;
    const atual = slides[idxAtual];
    const ant = slides[(idxAtual - 1 + slides.length) % slides.length];
    const prox = slides[(idxAtual + 1) % slides.length];

    if (principal && !reduzido) {
      principal.classList.add("trocando");
      setTimeout(() => {
        if (slideImg) { slideImg.src = atual.img; slideImg.alt = atual.alt; }
        if (slideTitulo) slideTitulo.textContent = atual.titulo;
        if (slideSub) slideSub.textContent = atual.sub;
        if (peekEsq) peekEsq.src = ant.img;
        if (peekDir) peekDir.src = prox.img;
        principal.classList.remove("trocando");
      }, 170);
    } else {
      if (slideImg) { slideImg.src = atual.img; slideImg.alt = atual.alt; }
      if (slideTitulo) slideTitulo.textContent = atual.titulo;
      if (slideSub) slideSub.textContent = atual.sub;
      if (peekEsq) peekEsq.src = ant.img;
      if (peekDir) peekDir.src = prox.img;
    }

    dots.forEach((d, i) => {
      d.classList.toggle("ativo", i === idxAtual);
      d.setAttribute("aria-current", String(i === idxAtual));
    });
    if (contador) contador.textContent = `${String(idxAtual + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
  }

  $("#car-prev")?.addEventListener("click", () => renderSlide(idxAtual - 1));
  $("#car-next")?.addEventListener("click", () => renderSlide(idxAtual + 1));
  $("#peek-esq")?.addEventListener("click", () => renderSlide(idxAtual - 1));
  $("#peek-dir")?.addEventListener("click", () => renderSlide(idxAtual + 1));
  dots.forEach((d) => d.addEventListener("click", () => renderSlide(parseInt(d.dataset.idx, 10))));

  // Lightbox para visualizar o frame ampliado
  const lightbox = $("#lightbox");
  const lbImg = $("#lightbox-img");
  const lbTitulo = $("#lightbox-titulo");
  const lbSub = $("#lightbox-sub");
  const abrirLightbox = () => {
    if (!lightbox) return;
    const atual = slides[idxAtual];
    if (lbImg) { lbImg.src = atual.img; lbImg.alt = atual.alt; }
    if (lbTitulo) lbTitulo.textContent = atual.titulo;
    if (lbSub) lbSub.textContent = atual.sub;
    lightbox.hidden = false;
  };
  const fecharLightbox = () => { if (lightbox) lightbox.hidden = true; };
  principal?.addEventListener("click", abrirLightbox);
  $("#lightbox-fechar")?.addEventListener("click", fecharLightbox);
  lightbox?.addEventListener("click", (e) => { if (e.target === lightbox) fecharLightbox(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") fecharLightbox(); });

  /* ---------- 7. cena presa curta: Na Ilha ---------- */
  const ilhaTc = $("#ilha-tc");
  if (!reduzido) {
    $$("[data-presa]").forEach((secao) => {
      const etapas = parseInt(secao.dataset.etapas || "0", 10);
      const itens = $$(".acende li", secao);
      secao.style.setProperty("--telas", secao.dataset.telas || "2.0");
      secao.setAttribute("data-etapa", "0");
      const atualizar = () => {
        const r = secao.getBoundingClientRect();
        const percurso = secao.offsetHeight - innerHeight;
        const prog = percurso > 0 ? limitar(-r.top / percurso, 0, 1) : 1;
        secao.style.setProperty("--progresso", prog.toFixed(4));
        if (ilhaTc) ilhaTc.textContent = formatTC(prog * 60);
        const etapa = etapas ? limitar(Math.floor(prog * etapas + 0.35), 0, etapas) : 0;
        if (secao.dataset.etapa !== String(etapa)) {
          secao.dataset.etapa = String(etapa);
          itens.forEach((li, i) => li.classList.toggle("acesa", i < etapa));
        }
      };
      addEventListener("scroll", () => requestAnimationFrame(atualizar), { passive: true });
      addEventListener("resize", atualizar);
      atualizar();
    });
    medir();
  }
})();
