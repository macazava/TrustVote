/* Controller · passo "Candidatos" do wizard: gere a lista em memória (state.dados.candidatos)
   e grava-a no servidor ao guardar (criar novos, atualizar alterados, apagar removidos). */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { api, elections } = TV;
  const team = (TV.team = TV.team || {});

  // Liga os campos do passo 2 à lista guardada em state.dados.candidatos
  function ligar(box, state, rerender) {
    const secao = box.querySelector('[data-step="2"]');
    const form = secao && secao.querySelector("[data-cand-form]");
    if (!form) return;
    const candidatos = state.dados.candidatos;
    const editor = secao.querySelector("[data-cand-editor]");
    const preview = secao.querySelector("[data-cand-preview]");
    const campo = (nome) => form.querySelector(`[name="cand-${nome}"]`);
    const orgaos = Object.keys(elections.orgaoLabels);
    const marcarOrgao = (valor) =>
      form.querySelectorAll('[name="cand-orgao"]').forEach((r) => (r.checked = r.value === valor));

    const ler = () => ({
      nome: campo("nome").value.trim(),
      partido: campo("partido").value.trim() || null,
      orgao: form.querySelector('[name="cand-orgao"]:checked')?.value || orgaos[0],
      curso: campo("curso").value.trim() || null,
      ano: campo("ano").value ? Number(campo("ano").value) : null,
      descricao: campo("descricao").value.trim() || null,
    });
    const atualizarPreview = () => { preview.innerHTML = TV.teamView.candidatePreview(ler()); };

    function abrir(indice) {
      campo("indice").value = indice == null ? "" : indice;
      form.querySelector("[data-cand-form-title]").textContent = indice == null ? "Novo candidato" : "Editar candidato";
      ["nome", "partido", "curso", "descricao"].forEach((n) => (campo(n).value = ""));
      campo("ano").value = "";
      marcarOrgao(orgaos[0]);
      const c = indice == null ? null : candidatos[indice];
      if (c) {
        campo("nome").value = c.nome || "";
        campo("partido").value = c.partido || "";
        campo("curso").value = c.curso || "";
        campo("ano").value = c.ano || "";
        campo("descricao").value = c.descricao || "";
        marcarOrgao(c.orgao);
      }
      editor.hidden = false;
      atualizarPreview();
      campo("nome").focus({ preventScroll: true });
    }
    const fechar = () => { editor.hidden = true; };

    secao.querySelector("[data-cand-add]")?.addEventListener("click", () => abrir(null));
    secao.querySelector("[data-cand-cancel]")?.addEventListener("click", fechar);
    form.querySelector("[data-cand-save]").addEventListener("click", () => {
      const dados = ler();
      if (!dados.nome) return campo("nome").focus();
      const indice = campo("indice").value;
      if (indice === "") candidatos.push({ ativo: true, ...dados });
      else candidatos[Number(indice)] = { ...candidatos[Number(indice)], ...dados };
      rerender();
    });
    secao.querySelectorAll("[data-cand-edit]").forEach((b) =>
      b.addEventListener("click", () => abrir(Number(b.dataset.candEdit)))
    );
    secao.querySelectorAll("[data-cand-remove]").forEach((b) =>
      b.addEventListener("click", () => { candidatos.splice(Number(b.dataset.candRemove), 1); rerender(); })
    );
    form.addEventListener("input", atualizarPreview);
    form.addEventListener("change", atualizarPreview);
    // Enter num campo não deve enviar o formulário exterior do wizard
    editor.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.target.tagName === "INPUT") event.preventDefault();
    });
  }

  // Grava no servidor: cria os novos, atualiza os alterados e apaga os removidos
  async function sincronizar(eid, originais, atuais) {
    const chave = (c) => [c.nome, c.partido || "", c.orgao, c.curso || "", c.ano || "", c.descricao || "", c.ativo !== false].join("|");
    const mantidos = new Set(atuais.filter((c) => c.id).map((c) => c.id));
    for (const c of originais) if (!mantidos.has(c.id)) await api.eleicoes.apagarCandidato(eid, c.id);
    for (const c of atuais) {
      const dados = { nome: c.nome, partido: c.partido || null, orgao: c.orgao, curso: c.curso || null, ano: c.ano || null, descricao: c.descricao || null, ativo: c.ativo !== false };
      if (!c.id) await api.eleicoes.criarCandidato(eid, dados);
      else {
        const antes = originais.find((o) => o.id === c.id);
        if (!antes || chave(antes) !== chave(c)) await api.eleicoes.atualizarCandidato(eid, c.id, dados);
      }
    }
  }

  team.candidatosStep = { ligar, sincronizar };
})();
