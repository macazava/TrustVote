/* Controller · páginas públicas: calendário, listas, resultados, histórico, comunicação e regras da plataforma */
document.addEventListener("DOMContentLoaded", () => {
  const { api, session, format, ui, publicView: view } = window.TrustVote;
  const { number, percent, date } = format;

  let resumoPromise = null;
  const resumo = () => (resumoPromise = resumoPromise || api.publico.resumo());

  // ===== Calendário =====
  const live = document.querySelector("[data-calendar-live]");
  if (live) {
    ui.mount(live, async () => {
      const dados = await resumo().catch(() => null);
      if (!dados) {
        live.innerHTML = ui.empty("Sem eleições agendadas", "As datas aparecem quando a comissão eleitoral agendar uma eleição.");
        document.querySelectorAll("[data-phase] .status-pill").forEach((pill) => (pill.textContent = "POR DEFINIR"));
        return;
      }
      const e = dados.eleicao;
      const now = Date.now();
      const inicio = Date.parse(e.data_inicio);
      const fim = Date.parse(e.data_fim);

      live.innerHTML = view.nextElection(e);

      const phases = {
        preparacao: now < inicio ? "A DECORRER" : "CONCLUÍDA",
        votacao: now < inicio ? `A PARTIR DE ${date(e.data_inicio).toUpperCase()}` : now < fim ? "A DECORRER" : "CONCLUÍDA",
        apuramento: e.estado === "encerrada" ? "CONCLUÍDO" : `APÓS ${date(e.data_fim).toUpperCase()}`,
      };
      // Estado de cada fase (concluída, em curso ou por vir), usado pelo CSS para a linha do tempo
      const states = {
        preparacao: now < inicio ? "current" : "done",
        votacao: now < inicio ? "next" : now < fim ? "current" : "done",
        apuramento: e.estado === "encerrada" ? "done" : now >= fim ? "current" : "next",
      };
      Object.entries(phases).forEach(([phase, label]) => {
        const article = document.querySelector(`[data-phase="${phase}"]`);
        const pill = article && article.querySelector(".status-pill");
        if (pill) pill.textContent = label;
        if (article) article.dataset.state = states[phase];
      });
    });
  }

  // ===== Estatísticas =====
  const liveValues = document.querySelectorAll("[data-live]");
  if (liveValues.length) {
    resumo()
      .then((dados) =>
        liveValues.forEach((el) => {
          const value = dados[el.dataset.live];
          el.textContent = el.dataset.live === "participacao" ? percent(value) : number(value);
        })
      )
      .catch(() => { });
  }

  // ===== Candidaturas =====
  const grid = document.querySelector("[data-candidates]");
  if (grid) {
    resumo()
      .then((dados) => {
        const lista = dados.candidatos || [];
        if (!lista.length) {
          grid.outerHTML = ui.empty("Ainda não existem candidaturas publicadas.", "As listas aparecem quando a comissão eleitoral as validar.", { label: "Ver calendário eleitoral", href: "calendario.html" });
          return;
        }
        // Um cartão por lista (campo "partido" da API)
        const grupos = new Map();
        lista.forEach((c) => {
          const nome = c.partido || c.nome;
          if (!grupos.has(nome)) grupos.set(nome, []);
          grupos.get(nome).push(c);
        });
        const listas = [...grupos].map(([nome, membros]) => ({ nome, membros }));
        grid.innerHTML = listas.map((lista) => view.listCard(lista.nome, lista.membros)).join("");
        grid.insertAdjacentHTML("beforebegin", view.listsSummary(dados.eleicao, listas.length));
        const comparador = document.querySelector("[data-list-comparison]");
        const formularioComparacao = document.querySelector("[data-list-comparison-form]");
        const primeiraLista = document.querySelector("[data-compare-first]");
        const segundaLista = document.querySelector("[data-compare-second]");
        const resultadoComparacao = document.querySelector("[data-compare-result]");
        if (comparador && formularioComparacao && primeiraLista && segundaLista && resultadoComparacao) {
          comparador.hidden = listas.length < 2;
          if (listas.length >= 2) {
            [primeiraLista, segundaLista].forEach((seletor) => {
              listas.forEach((lista, indice) => {
                const opcao = document.createElement("option");
                opcao.value = String(indice);
                opcao.textContent = lista.nome;
                seletor.append(opcao);
              });
            });
            formularioComparacao.addEventListener("submit", (evento) => {
              evento.preventDefault();
              const indicePrimeira = Number(primeiraLista.value);
              const indiceSegunda = Number(segundaLista.value);
              if (
                !Number.isInteger(indicePrimeira) ||
                !Number.isInteger(indiceSegunda) ||
                indicePrimeira < 0 ||
                indiceSegunda < 0 ||
                indicePrimeira >= listas.length ||
                indiceSegunda >= listas.length
              ) {
                resultadoComparacao.innerHTML =
                  '<p class="form-message" role="alert">Selecione duas listas válidas.</p>';
                return;
              }
              if (indicePrimeira === indiceSegunda) {
                resultadoComparacao.innerHTML =
                  '<p class="form-message" role="alert">Escolha duas listas diferentes para comparar.</p>';
                return;
              }
              resultadoComparacao.innerHTML = view.listComparison(
                listas[indicePrimeira],
                listas[indiceSegunda]
              );
            });
          }
        }
        const lead = document.querySelector("[data-listas-lead]");
        if (lead) lead.textContent = `Listas candidatas a ${dados.eleicao.titulo}: quem são e o que propõem.`;
        const notice = grid.parentElement.querySelector(".notice");
        // O resumo por cima das listas já diz quantas há e de que eleição: o aviso de carregamento sai
        if (notice) notice.remove();
      })
      .catch(() => {
        grid.outerHTML = ui.empty("Ainda não existem candidaturas publicadas.", "As listas aparecem quando a comissão eleitoral as validar.", { label: "Ver calendário eleitoral", href: "calendario.html" });
      });
  }

  // ===== Resultados: um quadro por eleição em curso ou encerrada (views/resultados.js) =====
  const results = document.querySelector("[data-results]");
  if (results) {
    const quadro = window.TrustVote.resultsView;
    ui.mount(results, async () => {
      const dados = await resumo().catch(() => null);
      const aoVivo = (id) => (dados && dados.eleicao.id === id ? dados : null);

      // Sem sessão: a participação ao vivo (é pública) e o convite para entrar
      if (!session.token()) {
        results.innerHTML =
          (dados && dados.eleicao.estado === "em_curso" ? quadro.pending(dados.eleicao, { aoVivo: dados }) : "") + view.loginForResults();
        return;
      }

      const lista = (await api.eleicoes.listar()).filter((e) => ["em_curso", "encerrada"].includes(e.estado));
      if (!lista.length) {
        results.innerHTML = ui.empty("Ainda não existem resultados.", "Os resultados aparecem quando uma eleição começa.", { label: "Ver calendário eleitoral", href: "calendario.html" });
        return;
      }
      // Encerradas primeiro; cada eleição com as datas e as listas (detalhe) e os resultados
      lista.sort((x, y) => (x.estado === "encerrada" ? 0 : 1) - (y.estado === "encerrada" ? 0 : 1));
      const blocos = await Promise.all(
        lista.map(async (resumida) => {
          const e = await api.eleicoes.detalhe(resumida.id).then(window.TrustVote.elections.view, () => resumida);
          try {
            return quadro.board(e, await api.votacao.resultados(e.id));
          } catch (error) {
            if (error.status === 409) return quadro.pending(e, { aoVivo: aoVivo(e.id) });
            return `<article class="dash-card results-board"><h2>${format.escapeHtml(e.titulo)}</h2><p class="form-message">${format.escapeHtml(error.message)}</p></article>`;
          }
        })
      );
      results.innerHTML = blocos.join("");
    });
    // Contagem decrescente até ao fecho ("Termina em 01d : 23h : 59m")
    setInterval(() => results.querySelectorAll("[data-countdown]").forEach((el) => (el.textContent = format.countdown(el.dataset.countdown))), 30000);
  }

  // ===== Comunicação: avisos gerados a partir da eleição em destaque =====
  const news = document.querySelector("[data-news]");
  if (news) {
    resumo()
      .then((dados) => (news.innerHTML = view.notices(dados)))
      .catch(() => (news.innerHTML = ui.empty("Sem avisos de momento", "Os avisos aparecem quando houver uma eleição agendada.")));
  }

  // ===== Como funciona: fecho da última eleição encerrada =====
  const lastCount = document.querySelector("[data-last-count]");
  if (lastCount) {
    api.publico
      .historico()
      .then((lista) => (lastCount.innerHTML = view.lastCount(lista[0])))
      .catch(() => (lastCount.innerHTML = view.lastCount(null)));
  }

  // ===== Regras da plataforma (duração da sessão, tentativas de login) lidas da API =====
  const config = document.querySelectorAll("[data-config]");
  if (config.length) {
    api.publico
      .configuracao()
      .then((c) => config.forEach((el) => (el.textContent = number(c[el.dataset.config]))))
      .catch(() => { });
  }

  // ===== Histórico =====
  const history = document.querySelector("[data-history]");
  if (history) {
    ui.mount(history, async () => {
      const lista = await api.publico.historico();
      history.innerHTML = lista.length
        ? lista.map(view.historyPeriod).join("")
        : ui.empty("Ainda não há eleições encerradas", "As eleições aparecem aqui depois de terminarem.");
      const stats = document.querySelector("[data-history-stats]");
      if (stats && lista.length) {
        stats.innerHTML = view.historyStats(lista);
        stats.hidden = false;
      }
    });
  }

  const historyDemo = document.querySelector("[data-history-demo]");
  if (historyDemo) {
    ui.mount(historyDemo, async () => {
      const lista = await api.publico.historicoDemonstracao();
      historyDemo.innerHTML = lista.length
        ? lista.map(view.historyDemoPeriod).join("")
        : ui.empty("Sem registos de demonstração", "Os exemplos sintéticos ainda não estão disponíveis.");
    });
  }

});
