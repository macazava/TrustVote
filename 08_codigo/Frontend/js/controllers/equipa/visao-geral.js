/* Controller · área da equipa, separador "Visão geral": junta os números da eleição em destaque */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { api, elections } = TV;
  const { panel, attempt, go } = TV.panels;
  const team = (TV.team = TV.team || {});

  // Texto do tempo que falta: "5 h", "1 dia", "3 dias" ou "Terminada"
  function timeLeft(fim) {
    if (fim === null) return null;
    if (fim <= 0) return "Terminada";
    if (fim < 864e5) return `${Math.ceil(fim / 36e5)} h`;
    const dias = Math.floor(fim / 864e5);
    return `${dias} ${dias === 1 ? "dia" : "dias"}`;
  }

  async function renderOverview() {
    const resumo = await api.eleicoes.listar();
    const lista = elections.byRecent(
      await Promise.all(resumo.map((e) => api.eleicoes.detalhe(e.id).then(elections.view)))
    );
    const eleicao = lista.find((e) => e.estado === "em_curso") || lista.find((e) => e.estado === "agendada") || null;
    const [stats, resultados] = eleicao
      ? await Promise.all([attempt(api.votacao.estatisticas(eleicao.id)), attempt(api.votacao.resultados(eleicao.id))])
      : [{ error: null }, { error: null }];
    const serie = (stats.data && stats.data.serie) || [];

    const el = panel("overview");
    el.innerHTML = TV.teamView.overview({
      eleicao,
      lista,
      stats,
      resultados,
      serie,
      ultimaHora: serie.length ? serie[serie.length - 1].votos : null,
      emCurso: lista.filter((e) => e.estado === "em_curso").length,
      encerradas: lista.filter((e) => e.estado === "encerrada").length,
      rondaAtual: resultados.data && resultados.data[resultados.data.length - 1],
      restante: timeLeft(eleicao && eleicao.fim ? Date.parse(eleicao.fim) - Date.now() : null),
    });

    el.querySelectorAll("[data-overview-edit]").forEach((button) =>
      button.addEventListener("click", () => {
        go("elections");
        team.renderElectionForm(Number(button.dataset.overviewEdit));
      })
    );
  }

  (TV.team = TV.team || {}).renderOverview = renderOverview;
})();
