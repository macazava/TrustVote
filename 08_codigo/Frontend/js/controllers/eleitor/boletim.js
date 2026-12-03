/* Controller · área do eleitor, boletim de voto: escolher → rever → depositar */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { api, ui, localReceipts } = TV;
  const { panel } = TV.panels;
  const voter = TV.voter;

  // ===== Rascunho do voto =====
  // A escolha marcada fica neste separador do navegador (sessionStorage) até depositar ou sair.
  // Se a sessão expirar a meio, ao voltar a entrar o boletim abre com a mesma opção marcada.
  const RASCUNHO = "trustvote:rascunho-voto";
  const rascunho = {
    ler(eleicaoId) {
      try {
        const r = JSON.parse(sessionStorage.getItem(RASCUNHO) || "null");
        return r && r.eleicao === eleicaoId ? r.candidato : null;
      } catch {
        return null;
      }
    },
    guardar(eleicaoId, candidatoId) {
      try {
        sessionStorage.setItem(RASCUNHO, JSON.stringify({ eleicao: eleicaoId, candidato: candidatoId }));
      } catch { }
    },
    apagar() {
      try {
        sessionStorage.removeItem(RASCUNHO);
      } catch { }
    },
  };

  // Passo 1: escolher (escolhidoId mantém a opção marcada ao voltar de "Alterar escolha")
  voter.openBallot = function openBallot(id, escolhidoId = null) {
    const e = voter.state.lista.find((x) => x.id === id);
    const el = panel("elections");
    if (!e || !e.aberta) return voter.renderElections();
    window.scrollTo({ top: 0, behavior: "smooth" });

    const guardado = rascunho.ler(e.id);
    const recuperado =
      escolhidoId !== null ? null : guardado === "branco" ? { id: "branco" } : e.candidatosRonda.find((c) => String(c.id) === String(guardado));
    el.innerHTML = TV.voterView.ballotPage(e, recuperado ? recuperado.id : escolhidoId);
    el.querySelector("h1").focus({ preventScroll: true });
    if (recuperado) ui.message(el.querySelector("[data-ballot] .form-message"), "Recuperámos a opção que tinha marcado antes de a sessão terminar.", true);

    el.querySelector("[data-back]").addEventListener("click", voter.renderElections);
    el.querySelector("[data-ballot]").addEventListener("change", (event) => {
      if (event.target.name === "candidate") rascunho.guardar(e.id, event.target.value);
    });
    el.querySelector("[data-ballot]").addEventListener("submit", (event) => {
      event.preventDefault();
      const escolhido = event.currentTarget.candidate.value;
      if (!escolhido) return ui.message(event.currentTarget.querySelector(".form-message"), "Selecione uma candidatura ou o voto em branco.");
      review(e, escolhido === "branco" ? null : e.candidatosRonda.find((c) => String(c.id) === escolhido));
    });
  };

  // Passo 2: rever e depositar (candidato = null é voto em branco)
  function review(e, candidato) {
    const el = panel("elections");
    el.innerHTML = TV.voterView.reviewPage(e, candidato);
    el.querySelector("h1").focus({ preventScroll: true });

    el.querySelector("[data-change]").addEventListener("click", () => voter.openBallot(e.id, candidato ? candidato.id : "branco"));
    // "Depositar voto" só fica ativo depois de confirmar a escolha
    const deposit = el.querySelector("[data-deposit]");
    el.querySelector("[data-confirm]").addEventListener("change", (event) => (deposit.disabled = !event.target.checked));
    el.querySelector("[data-deposit]").addEventListener("click", async (event) => {
      try {
        const res = await ui.busy(event.currentTarget, "A depositar…", () => api.votacao.votar(e.id, e.ronda.numero, candidato ? candidato.id : null));
        const recibo = { eleicao_id: e.id, eleicao_titulo: e.titulo, ronda: e.ronda.numero, recibo: res.recibo, hash: res.hash, data: res.data };
        localReceipts.save(recibo);
        e.votou = true;
        e.participacao = { votou: true, ronda: e.ronda.numero, data: res.data };
        done(recibo);
        voter.renderOverview();
      } catch (error) {
        // 409: este eleitor já tinha votado (ex.: pedido repetido) — o voto não conta duas vezes
        if (error.status === 409) {
          e.votou = true;
          voter.renderOverview();
          return done(null);
        }
        ui.message(el.querySelector("[data-vote-message]"), error.message);
      }
    });
  }

  // Passo 3: voto depositado (recibo = null quando já tinha votado)
  function done(recibo) {
    rascunho.apagar();
    panel("elections").innerHTML = TV.voterView.donePage(recibo);
    panel("elections").querySelector("h1").focus({ preventScroll: true });
    // Descarregar o recibo em PDF logo a seguir a votar
    panel("elections")
      .querySelector("[data-download-receipt]")
      ?.addEventListener("click", () => TV.download.ficheiro(`recibo-${recibo.recibo}.pdf`, TV.reciboPdf(recibo), "application/pdf"));
    voter.loadReceipts();
    voter.renderProfile();
  }
})();
