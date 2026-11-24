/* TrustVote · efeitos da página inicial (pages/inicio.html). Só CSS e JavaScript nativo.
   O CSS está em css/paginas/inicio-efeitos.css. Para reverter: tirar o <script> e o @import.

   Completa o que js/motion.js já faz em todas as páginas:
   1. Revelação ao scroll: as garantias aparecem em cascata (0,1 s entre cada uma) e tudo sobe 16 px
      (o deslocamento está no CSS; o motion.js põe as classes).
   2. Contador de participação: conta de 0 até ao valor em ~1,2 s (ease-out), em pt-PT ("61,4%"),
      com a barra a crescer ao mesmo tempo; só começa quando o cartão fica visível.
   3. Cabeçalho: vidro desfocado e sombra a partir de 10 px de scroll.
   4. Contexto no cartão "Eleição atual": contagem decrescente para a próxima eleição agendada
      (ou link para o calendário) e linha do tempo das fases.
   Com prefers-reduced-motion nada anima: os valores finais aparecem logo. */
(function () {
  "use strict";

  if (document.body?.dataset.page !== "home") return;

  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pctFmt = new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  // Os scripts com defer correm antes do DOMContentLoaded e por esta ordem: marcar já o número e a barra
  // do cartão impede o motion.js de os animar também (ele ignora data-tv-count / data-tv-bar).
  const turnout = document.querySelector("[data-hub-turnout]");
  const barra = document.querySelector("[data-hub-bar]");
  if (turnout) turnout.dataset.tvCount = "";
  if (barra) barra.dataset.tvBar = "";

  document.addEventListener("DOMContentLoaded", () => {
    // O motion.js arranca depois deste ficheiro: o setTimeout deixa-o acabar primeiro,
    // para estes valores ficarem por cima dos dele.
    setTimeout(() => {
      // ===== 1. Garantias em cascata (o motion.js põe 60 ms; aqui passa a 0,1 s) =====
      document.querySelectorAll(".hero-trust > li").forEach((li, i) => li.style.setProperty("--tv-delay", `${i * 100}ms`));

      // ===== 3. Cabeçalho com vidro a partir de 10 px (o motion.js usa 4 px) =====
      const cabecalho = document.querySelector(".site-header");
      const marcar = () => cabecalho?.classList.toggle("is-scrolled", window.scrollY > 10);
      addEventListener("scroll", marcar, { passive: true });
      marcar();
    });
  });

  // ===== 2. Contador de participação =====
  const progresso = document.querySelector(".hub-progress");
  let animacao = 0;
  let jaContou = false;

  function mostrarFinal(valor) {
    turnout.textContent = `${pctFmt.format(valor)}%`;
    barra.style.width = `${Math.min(100, valor)}%`;
  }

  function contar(valor) {
    cancelAnimationFrame(animacao);
    // Enquanto conta, o leitor de ecrã espera pelo valor final (aria-busy), em vez de ler cada passo
    progresso.setAttribute("aria-busy", "true");
    const t0 = performance.now();
    const passo = (agora) => {
      const t = Math.min(1, (agora - t0) / 1200);
      const v = valor * (1 - Math.pow(1 - t, 3)); // ease-out
      turnout.textContent = `${pctFmt.format(v)}%`;
      barra.style.width = `${Math.min(100, v)}%`;
      if (t < 1) animacao = requestAnimationFrame(passo);
      else progresso.removeAttribute("aria-busy");
    };
    animacao = requestAnimationFrame(passo);
  }

  // Primeira vez: conta quando o cartão aparece. Atualizações ao vivo: valor novo, sem animação.
  function atualizarParticipacao(resumo) {
    if (!turnout || !barra || !progresso) return;
    const valor = Number(resumo.participacao) || 0;
    if (jaContou || reduzido || !("IntersectionObserver" in window)) {
      cancelAnimationFrame(animacao);
      progresso.removeAttribute("aria-busy");
      jaContou = true;
      return mostrarFinal(valor);
    }
    jaContou = true;
    mostrarFinal(0);
    const vista = new IntersectionObserver(
      (entradas) => {
        if (!entradas.some((e) => e.isIntersecting)) return;
        vista.disconnect();
        contar(valor);
      },
      { threshold: 0.3 }
    );
    vista.observe(progresso);
  }

  // ===== 4. Contexto: próxima eleição e fases =====
  const contexto = document.querySelector("[data-hub-context]");
  let relogio = 0;

  // A base de dados não guarda datas de candidaturas nem de campanha: a fase vem do estado da eleição
  const FASES = ["Candidaturas", "Campanha", "Votação", "Resultados"];
  const faseDoEstado = { agendada: 1, em_curso: 2, encerrada: 3 };

  // Dias, horas e minutos que faltam, com o texto para o leitor de ecrã
  function contagem(iso) {
    const falta = Math.max(0, Date.parse(iso) - Date.now());
    const d = Math.floor(falta / 864e5);
    const h = Math.floor((falta % 864e5) / 36e5);
    const m = Math.floor((falta % 36e5) / 6e4);
    const bloco = (n, um, varios) => `<span><b>${String(n).padStart(2, "0")}</b><small>${n === 1 ? um : varios}</small></span>`;
    return {
      html: bloco(d, "dia", "dias") + bloco(h, "hora", "horas") + bloco(m, "minuto", "minutos"),
      texto: `${d} ${d === 1 ? "dia" : "dias"}, ${h} ${h === 1 ? "hora" : "horas"} e ${m} ${m === 1 ? "minuto" : "minutos"}`,
    };
  }

  function fasesHtml(atual) {
    return `
      <ol class="hub-phases" aria-label="Fases da eleição">
        ${FASES.map((nome, i) => {
          const estado = i < atual ? "is-done" : i === atual ? "is-current" : "";
          return `<li class="${estado}"${i === atual ? ' aria-current="step"' : ""}><span aria-hidden="true"></span>${nome}</li>`;
        }).join("")}
      </ol>`;
  }

  function mostrarContexto(resumo, online) {
    if (!contexto) return;
    clearInterval(relogio);
    const eleicao = resumo && resumo.eleicao;
    if (!online) {
      contexto.hidden = true;
      return;
    }
    const abre = eleicao && eleicao.estado === "agendada" && eleicao.data_inicio;
    let html = "";
    if (abre && Date.parse(abre) > Date.now()) {
      const c = contagem(abre);
      html += `
        <p class="hub-countdown-label">A votação abre dentro de</p>
        <p class="hub-countdown" data-hub-countdown role="timer" aria-label="${c.texto}">${c.html}</p>`;
    } else if (!eleicao || eleicao.estado !== "em_curso") {
      html += `<p class="hub-calendar-link"><a class="text-link" href="calendario.html">Ver o calendário eleitoral <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg></a></p>`;
    }
    if (eleicao && eleicao.estado in faseDoEstado) html += fasesHtml(faseDoEstado[eleicao.estado]);
    contexto.innerHTML = html;
    contexto.hidden = !html;

    // A contagem atualiza-se a cada 30 s (só os minutos mudam à vista)
    const alvo = contexto.querySelector("[data-hub-countdown]");
    if (alvo) {
      relogio = setInterval(() => {
        if (!alvo.isConnected) return clearInterval(relogio);
        const c = contagem(abre);
        alvo.innerHTML = c.html;
        alvo.setAttribute("aria-label", c.texto);
      }, 30000);
    }
  }

  // controllers/publico/inicio.js avisa sempre que desenha o cartão (dados iniciais e ao vivo)
  document.addEventListener("trustvote:cartao-eleicao", (event) => {
    const { resumo, online } = event.detail || {};
    if (resumo && resumo.eleicao) atualizarParticipacao(resumo);
    mostrarContexto(resumo, online);
  });
})();
