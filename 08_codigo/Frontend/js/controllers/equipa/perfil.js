/* Controller · área da equipa, "Perfil" (abre ao clicar no avatar do topo):
   alterar a palavra-passe e ativar/desativar a autenticação de dois fatores */
(function () {
  "use strict";

  const TV = window.TrustVote;
  const { session, password } = TV;
  const { panel } = TV.panels;
  const team = (TV.team = TV.team || {});

  team.renderProfile = async function renderProfile() {
    const el = panel("profile");
    el.innerHTML = TV.teamView.profilePage(session.user);

    // ===== Palavra-passe: o formulário abre e fecha na própria linha =====
    password.wire(el);
    const abrir = el.querySelector("[data-password-toggle]");
    const caixa = el.querySelector("#perfil-password");
    const form = caixa.querySelector("form");
    const mostrar = (sim) => {
      caixa.hidden = !sim;
      abrir.setAttribute("aria-expanded", String(sim));
      abrir.hidden = sim;
      if (sim) form.atual.focus();
      else {
        form.reset();
        TV.ui.message(form.querySelector(".form-message"), "");
        abrir.focus();
      }
    };
    abrir.addEventListener("click", () => mostrar(true));
    el.querySelector("[data-password-cancel]").addEventListener("click", () => mostrar(false));

    // ===== Autenticação de dois fatores (controllers/comum/dois-fatores.js) =====
    TV.twoFactor.wire(el, () => (renderProfile(), el));
  };
})();
