/* Controller · página de login: estado do servidor e envio do formulário (entrar ou criar conta) */
document.addEventListener("DOMContentLoaded", () => {
  const { api, session, ui } = window.TrustVote;
  const form = document.querySelector("#auth-form");
  if (!form) return;

  const message = form.querySelector(".form-message");
  const confirmField = document.querySelector("#confirm-field");
  const codeField = document.querySelector("#code-field");
  const registerLink = form.querySelector(".register-link");
  const loginLink = form.querySelector("[data-login-link]");
  const serverStatus = document.querySelector("[data-server-status]");
  const params = new URLSearchParams(window.location.search);

  const role = () => (document.querySelector(".role-switch .active") || {}).dataset?.role || "eleitor";
  const isRegister = () => !confirmField.hidden;

  // ===== Autenticação de dois fatores =====
  // Resposta do servidor quando a conta tem 2FA e o código não foi enviado
  // (CODIGO_2FA_EM_FALTA em Backend/app/services/autenticacao.py).
  const CODIGO_EM_FALTA = "Indique o código da aplicação autenticadora.";

  function pedirCodigo(mostrar) {
    codeField.hidden = !mostrar;
    form.elements.codigo.required = mostrar;
    if (!mostrar) form.elements.codigo.value = "";
  }

  // Outro e-mail pode ser de uma conta sem 2FA: o campo só volta se o servidor o pedir
  form.elements.email.addEventListener("input", () => pedirCodigo(false));

  // ===== Links entre "iniciar sessão" e "criar conta" =====
  function sync() {
    const team = role() === "equipa";
    registerLink.hidden = isRegister() || team;
    loginLink.hidden = !isRegister();
    if (isRegister()) pedirCodigo(false);
  }

  document.querySelectorAll("[data-role], [data-mode]").forEach((button) => button.addEventListener("click", sync));
  loginLink.addEventListener("click", () => {
    document.querySelector('.mode-switch [data-mode="login"]').click();
    sync();
  });

  if (params.get("motivo") === "expirada") ui.message(message, "A sessão terminou. Inicie sessão novamente.");

  // ===== Estado do servidor =====
  api
    .health()
    .then((res) => {
      serverStatus.classList.add(res.ok ? "is-ok" : "is-down");
      serverStatus.textContent = res.ok ? `Servidor disponível (${res.latency} ms)` : "Servidor com problemas";
    })
    .catch(() => {
      serverStatus.classList.add("is-down");
      serverStatus.textContent = "Servidor indisponível";
    });

  // ===== Sessão já iniciada =====
  const claims = session.claims();
  if (claims && params.get("area") === "equipa" && claims.perfil !== "administrador") {
    // Eleitor com sessão aberta a tentar entrar na área da equipa: pode terminar a sessão aqui mesmo
    ui.message(message, "");
    message.innerHTML = `Está ligado como eleitor · <button class="link-button" type="button" data-end-session>Terminar sessão</button>`;
    message.querySelector("[data-end-session]").addEventListener("click", () => {
      // Avisa o servidor (sem esperar mais de 1,5 s) e fica nesta página, pronta para a conta da equipa
      Promise.race([api.auth.logout().catch(() => { }), new Promise((ok) => setTimeout(ok, 1500))]).then(() => {
        session.clear();
        window.location.reload();
      });
    });
  } else if (claims) {
    const panel = claims.perfil === "administrador" ? "equipa.html" : "eleitor.html";
    ui.message(message, "");
    message.innerHTML = `Já tem sessão iniciada. <a href="${panel}">Continuar para a sua área ${window.TrustVote.icon("arrow-right")}</a>`;
  }

  // ===== Envio do formulário (único sítio com validação e pedido ao servidor) =====
  let aEnviar = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (aEnviar) return; // evita dois pedidos com duplo clique ou Enter repetido
    ui.message(message, "");
    if (!form.reportValidity()) return;

    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    const remember = form.elements.remember.checked;
    const submit = form.querySelector('[type="submit"]');

    if (isRegister()) {
      if (role() === "equipa") return ui.message(message, "As contas da equipa são criadas por um administrador.");
      if (password !== form.elements.confirm.value) return ui.message(message, "As palavras-passe não coincidem.");
      if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        return ui.message(message, "A palavra-passe tem de ter pelo menos 8 caracteres, com letras e números.");
      }
      if (!form.elements.terms.checked) return ui.message(message, "É necessário aceitar os termos de utilização.");
    }

    aEnviar = true;
    try {
      await ui.busy(submit, isRegister() ? "A criar conta…" : "A entrar…", async () => {
        if (isRegister()) {
          await api.auth.registo({
            nome_utilizador: form.elements.name.value.trim(),
            email,
            num_estudante: form.elements.numero.value.trim(),
            curso: form.elements.curso.value.trim(),
            password,
          });
        }
        const dados = { email, password };
        if (!codeField.hidden) dados.codigo = form.elements.codigo.value.trim();
        session.save(await api.auth.login(dados), remember);
      });
    } catch (error) {
      aEnviar = false;
      if (error.message === CODIGO_EM_FALTA) {
        pedirCodigo(true);
        form.elements.codigo.focus();
        return ui.message(
          message,
          "Esta conta tem autenticação de dois fatores. Introduza o código de 6 dígitos da aplicação autenticadora."
        );
      }
      if (!codeField.hidden) form.elements.codigo.select();
      return ui.message(message, error.message);
    }

    try {
      const user = await session.refresh();
      if (role() === "equipa" && !session.isAdmin(user)) {
        session.clear();
        return ui.message(message, "Esta conta não tem acesso à área da equipa.");
      }
      window.location.href = session.isAdmin(user) ? "equipa.html" : "eleitor.html";
    } catch (error) {
      ui.message(message, error.message);
    } finally {
      aEnviar = false;
    }
  });

  sync();
});
