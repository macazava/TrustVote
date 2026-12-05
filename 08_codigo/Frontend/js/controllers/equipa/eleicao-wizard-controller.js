/* Controller · área da equipa, formulário "Criar/Editar eleição" em passos (wizard).
   Gere o estado (passo atual, dados, erros), validação por passo, navegação,
   modal de confirmação e criação automática com fecho animado do formulário. */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { api, ui, elections } = TV;
  const { panel } = TV.panels;
  const team = (TV.team = TV.team || {});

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

  const toInput = (date) => elections.toLocalInput(date.toISOString());
  const daquiA = (min) => {
    const d = new Date(Date.now() + min * 6e4);
    d.setSeconds(0, 0);
    return new Date(d.getTime() + 6e4);
  };

  // Lê os campos do formulário para o estado.
  // Só os campos presentes no passo atual são lidos: cada passo mostra apenas
  // alguns, e ler os ausentes reescreveria o resto para vazio (perda de dados).
  function lerForm(form, state) {
    const dados = state.dados;
    if (form.titulo) dados.titulo = form.titulo.value.trim();
    if (form.descricao) dados.descricao = form.descricao.value.trim();
    if (form.inicio) dados.inicio = form.inicio.value;
    if (form.fim) dados.fim = form.fim.value;
    if (form.quorum) dados.quorum = form.quorum.value;
    const auto = form.querySelector("[data-auto-close]");
    if (auto) dados.auto = auto.getAttribute("aria-checked") === "true";
    if (form.estado) dados.estado = form.estado.value;
  }

  // Validação de um passo: devolve true se estiver OK, preenche state.erros
  function validarPasso(passo, state) {
    const erros = {};
    if (passo === 1 && state.dados.titulo.length < 3)
      erros.titulo = "O título precisa de pelo menos 3 caracteres.";
    if (passo === 3) {
      const ini = Date.parse(state.dados.inicio);
      const fim = Date.parse(state.dados.fim);
      if (!state.dados.inicio) erros.inicio = "Escolha a data de abertura.";
      if (!state.dados.fim) erros.fim = "Escolha a data de fecho.";
      if (state.dados.inicio && state.dados.fim) {
        if (fim <= ini) erros.fim = "A hora de fecho tem de ser depois da abertura.";
        else if (ini <= Date.now()) erros.inicio = "A abertura não pode estar no passado.";
      }
    }
    state.erros = erros;
    return Object.keys(erros).length === 0;
  }

  // Modal de confirmação está em eleicao-confirmacao.js (team.electionConfirmModal)

  team.renderElectionForm = async function renderElectionForm(id) {
    const el = panel("elections");
    el.innerHTML = ui.loading();
    window.scrollTo({ top: 0, behavior: "smooth" });
    const e = id ? elections.view(await api.eleicoes.detalhe(id)) : null;
    const editavel = !e || ["rascunho", "agendada"].includes(e.estado);
    const r1 = e && (e.rondas || []).find((r) => r.numero === 1);

    const state = {
      atual: 1,
      dados: {
        titulo: e?.titulo || "",
        descricao: e?.descricao || "",
        inicio: r1 ? elections.toLocalInput(r1.data_inicio) : "",
        fim: r1 ? elections.toLocalInput(r1.data_fim) : "",
        quorum: e ? Number(e.quorum || 0) : 0,
        auto: !e || e.encerramento_automatico !== false,
        estado: e?.estado || "",
        candidatos: (e?.candidatos || []).map((c) => ({ ...c })),
      },
      erros: {},
    };

    // O wizard é o único bloco que muda a cada passo; o cartão das rondas fica
    // fora dele para não desaparecer.
    el.innerHTML = `<div data-wizard></div>${e ? '<div data-rounds-card></div>' : ""}`;
    const wizardBox = el.querySelector("[data-wizard]");

    function render() {
      wizardBox.innerHTML = TV.teamView.electionWizard(e, { editavel, next: e && transitions[e.estado], state });
      ligar();
    }

    function ligar() {
      const form = wizardBox.querySelector("[data-election-form]");
      if (!form) return;
      const message = form.querySelector(".form-message");

      form.addEventListener("input", () => lerForm(form, state));
      form.addEventListener("change", () => lerForm(form, state));

      const range = form.querySelector("[data-quorum-range]");
      range?.addEventListener("input", () => { form.quorum.value = range.value; lerForm(form, state); });
      form.quorum?.addEventListener("input", () => { range.value = form.quorum.value || 0; lerForm(form, state); });

      form.querySelector("[data-auto-close]")?.addEventListener("click", (ev) => {
        const b = ev.currentTarget;
        b.setAttribute("aria-checked", String(b.getAttribute("aria-checked") !== "true"));
        lerForm(form, state);
      });

      form.querySelector("[data-start-now]")?.addEventListener("click", () => {
        const dur = (Date.parse(state.dados.fim) - Date.parse(state.dados.inicio)) / 6e4;
        const inicio = daquiA(5);
        state.dados.inicio = toInput(inicio);
        state.dados.fim = toInput(new Date(inicio.getTime() + (dur > 0 ? dur : 1440) * 6e4));
        render();
      });
      form.querySelectorAll("[data-duration]").forEach((chip) =>
        chip.addEventListener("click", () => {
          if (!state.dados.inicio) state.dados.inicio = toInput(daquiA(5));
          state.dados.fim = toInput(new Date(Date.parse(state.dados.inicio) + Number(chip.dataset.duration) * 6e4));
          render();
        })
      );

      form.querySelector("[data-nav='back']")?.addEventListener("click", () => {
        lerForm(form, state);
        if (state.atual > 1) { state.atual--; render(); }
      });
      form.querySelector("[data-nav='next']")?.addEventListener("click", () => {
        lerForm(form, state);
        if (validarPasso(state.atual, state)) { state.atual++; state.erros = {}; render(); }
        else render();
      });
      form.querySelectorAll("[data-goto]").forEach((b) =>
        b.addEventListener("click", () => { lerForm(form, state); state.atual = Number(b.dataset.goto); render(); })
      );

      form.querySelector("[data-nav='submit']")?.addEventListener("click", () => {
        lerForm(form, state);
        if (e) guardarAlteracoes(form, message);
        else confirmarCriar(form, message);
      });

      // Passo "Candidatos": liga o editor da lista em memória (só existe no passo 2)
      team.candidatosStep?.ligar(wizardBox, state, render);
    }

    // Editar: guarda as alterações (com confirmação para mudança de estado)
    async function guardarAlteracoes(form, message) {
      const mudanca = e && state.dados.estado && transitions[e.estado];
      if (mudanca && !(await ui.confirm({ title: `Passar a eleição para "${mudanca[1]}"?`, text: avisos[mudanca[0]], ok: `Sim, ${mudanca[0]}` }))) return;
      try {
        await ui.busy(form.querySelector("[data-nav='submit']"), "A guardar…", async () => {
          const dados = { titulo: state.dados.titulo, descricao: state.dados.descricao || null, quorum: Number(state.dados.quorum || 0), encerramento_automatico: state.dados.auto };
          const datas = { data_inicio: elections.fromLocalInput(state.dados.inicio), data_fim: elections.fromLocalInput(state.dados.fim) };
          if (editavel) {
            await api.eleicoes.atualizar(e.id, dados);
            if (r1) await api.eleicoes.atualizarRonda(e.id, 1, datas);
            else await api.eleicoes.criarRonda(e.id, datas);
            await team.candidatosStep?.sincronizar(e.id, e.candidatos || [], state.dados.candidatos);
          }
          if (state.dados.estado) await api.eleicoes.acao(e.id, state.dados.estado);
        });
        ui.toast("Eleição atualizada.");
        renderElectionForm(id);
      } catch (error) {
        ui.message(message, error.message);
      }
    }

    // Criar: confirmar, guardar candidatos e voltar à lista de eleições.
    async function confirmarCriar() {
      let novaId;
      const ok = await team.electionConfirmModal(state.dados, async () => {
        const dados = { titulo: state.dados.titulo, descricao: state.dados.descricao || null, quorum: Number(state.dados.quorum || 0), encerramento_automatico: state.dados.auto };
        const datas = { data_inicio: elections.fromLocalInput(state.dados.inicio), data_fim: elections.fromLocalInput(state.dados.fim) };
        const nova = await api.eleicoes.criar(dados);
        await api.eleicoes.criarRonda(nova.id, datas);
        novaId = nova.id;
      });
      if (!ok) return; // utilizador cancelou ou a criação falhou (erro já mostrado no modal)

      // Grava os candidatos acrescentados no passo 2
      try {
        await team.candidatosStep?.sincronizar(novaId, [], state.dados.candidatos);
      } catch (error) {
        ui.toast(error.message, true);
      }

      // Fecha o formulário com animação suave
      const card = wizardBox.querySelector(".wizard-card");
      if (card) {
        card.style.transition = "opacity 200ms var(--ease-out), transform 200ms var(--ease-out)";
        card.style.opacity = "0";
        card.style.transform = "translateY(-8px)";
      }
      ui.toast("Eleição criada.");
      // Fecha o formulário e mantém a equipa no separador da lista de eleições.
      setTimeout(() => ui.mount(panel("elections"), team.renderElectionList), 220);
    }

    render();

    // O cartão das rondas só em edição; os candidatos são um passo do wizard
    if (e) {
      team.renderRoundsCard?.(e);
    }
  };
})();
