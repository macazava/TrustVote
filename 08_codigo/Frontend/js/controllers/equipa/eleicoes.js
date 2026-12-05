/* Controller · área da equipa, separador "Eleições": lista de eleições e formulário para criar ou editar */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { api, ui, elections } = TV;
  const { panel, attempt } = TV.panels;
  const team = (TV.team = TV.team || {});

  // Próximo estado de cada eleição: [ação na API, nome que aparece no menu]
  const transitions = {
    rascunho: ["agendar", "Agendada"],
    agendada: ["iniciar", "Em curso"],
    em_curso: ["encerrar", "Encerrada"],
  };
  const avisos = {
    agendar: "Os eleitores passam a ver a eleição e as datas. Os candidatos deixam de poder ser adicionados ou removidos.",
    iniciar: "A votação abre para todos os eleitores registados.",
    encerrar: "A votação fecha, já não é possível votar e os votos são apurados. Os resultados passam a ser finais.",
  };

  // As tarefas automáticas do servidor correm a cada 30 s: depois da hora, espera-se um pouco mais
  const ATRASO_SERVIDOR = 35000;

  // Um só relógio por separador: cada novo ecrã cancela o anterior
  let relogio = null;
  function tick(raiz, fn, ms) {
    clearInterval(relogio);
    relogio = setInterval(() => (raiz.isConnected ? fn() : clearInterval(relogio)), ms);
  }

  // Data local no formato do <input type="datetime-local">
  const toInput = (date) => elections.toLocalInput(date.toISOString());
  // Agora + n minutos, arredondado ao minuto seguinte
  const daquiA = (min) => {
    const d = new Date(Date.now() + min * 6e4);
    d.setSeconds(0, 0);
    return new Date(d.getTime() + 6e4);
  };

  team.renderElectionList = async function renderElectionList() {
    const el = panel("elections");
    const lista = await api.eleicoes.listar();
    const detalhes = await Promise.all(lista.map((e) => api.eleicoes.detalhe(e.id).then(elections.view)));
    const stats = await Promise.all(detalhes.map((e) => (e.estado === "rascunho" ? { error: true } : attempt(api.votacao.estatisticas(e.id)))));

    el.innerHTML = TV.teamView.electionList(detalhes, stats);

    el.querySelector("[data-new]").addEventListener("click", () => team.renderElectionForm(null));
    el.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => team.renderElectionForm(Number(b.dataset.edit))));

    // Contagens decrescentes; quando uma chega a zero, o servidor abre ou encerra a eleição
    // sozinho e a lista recarrega-se para mostrar o novo estado.
    const raiz = el.querySelector("[data-new]");
    let recarregar = null;
    const atualizar = () => {
      el.querySelectorAll("[data-countdown]").forEach((b) => {
        const passou = Date.parse(b.dataset.countdown) <= Date.now();
        b.textContent = passou ? "a atualizar…" : TV.format.countdown(b.dataset.countdown);
        if (passou && !recarregar)
          recarregar = setTimeout(() => raiz.isConnected && ui.mount(el, team.renderElectionList), ATRASO_SERVIDOR);
      });
    };
    atualizar();
    tick(raiz, atualizar, 15000);
  };

  // O formulário de criar/editar eleição (wizard em passos) está em
  // eleicao-wizard-controller.js e eleicao-confirmacao.js.
})();
