/* Controller · auxiliares do fluxo "Criar eleição": modal de confirmação e
   lista de eleições com destaque breve na que acabou de ser criada.
   Separado de eleicao-wizard-controller.js para manter os ficheiros < 200 linhas. */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { ui } = TV;
  const { panel } = TV.panels;
  const team = (TV.team = TV.team || {});

  // Modal de confirmação antes de criar: mostra título, datas e a pergunta.
  // Recebe um callback async onConfirm(). O botão "Confirmar" fica em loading
  // enquanto a criação corre; em caso de erro o modal mantém-se aberto com a mensagem.
  // Devolve true se a criação teve sucesso, false em "Cancelar" ou Esc.
  team.electionConfirmModal = function (dados, onConfirm) {
    return new Promise((resolve) => {
      const dialog = document.createElement("dialog");
      dialog.className = "confirm-create";
      dialog.innerHTML = `
        <form method="dialog">
          <h2>Criar esta eleição?</h2>
          <div class="confirm-summary">
            <b>${TV.format.escapeHtml(dados.titulo)}</b>
            <small>${dados.inicio ? TV.format.dateTime(dados.inicio) : "—"} → ${dados.fim ? TV.format.dateTime(dados.fim) : "—"}</small>
          </div>
          <p class="muted">Tens a certeza que queres criar esta eleição?</p>
          <p class="form-message confirm-error" role="alert" hidden></p>
          <div class="form-actions">
            <button class="button button-light" value="cancelar" type="button" data-cancel>Cancelar</button>
            <button class="button button-primary" value="ok" type="button" data-ok>Confirmar</button>
          </div>
        </form>`;
      document.body.appendChild(dialog);
      const form = dialog.querySelector("form");
      const okBtn = form.querySelector("[data-ok]");
      const cancelBtn = form.querySelector("[data-cancel]");
      const errorEl = form.querySelector(".confirm-error");
      const textoOriginal = okBtn.textContent;

      function mostrarErro(texto) {
        errorEl.textContent = texto + " · Tenta novamente.";
        errorEl.hidden = false;
      }

      okBtn.addEventListener("click", async () => {
        errorEl.hidden = true;
        okBtn.disabled = true;
        cancelBtn.disabled = true;
        okBtn.setAttribute("aria-busy", "true");
        okBtn.textContent = "A criar…";
        try {
          await onConfirm();
          dialog.close("ok");
        } catch (error) {
          okBtn.disabled = false;
          cancelBtn.disabled = false;
          okBtn.removeAttribute("aria-busy");
          okBtn.textContent = textoOriginal;
          mostrarErro(error.message);
        }
      });

      cancelBtn.addEventListener("click", () => dialog.close("cancelar"));
      dialog.addEventListener("close", () => {
        const ok = dialog.returnValue === "ok";
        dialog.remove();
        resolve(ok);
      });
      // O <dialog> nativo (showModal) já trata de Esc e de prender o foco.
      dialog.showModal();
      okBtn.focus();
    });
  };

  // Lista de eleições com destaque breve na linha que acabou de ser criada
  team.renderElectionListComDestaque = async function (idDestaque) {
    await team.renderElectionList();
    const el = panel("elections");
    const linha = el.querySelector(`[data-edit="${idDestaque}"]`)?.closest(".election-row");
    if (linha) {
      linha.classList.add("is-new");
      linha.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => linha.classList.remove("is-new"), 1300);
    }
  };
})();
