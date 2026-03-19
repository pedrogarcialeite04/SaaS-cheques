export function formataDataBR(data) {
  const d = new Date(data);
  return Number.isNaN(d.getTime()) ? data : d.toLocaleDateString("pt-BR");
}

export function formataCurrency(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function showToast(message, variant = "info", timeout = 3500) {
  const stack = document.getElementById("toast-stack");
  if (!stack) return;

  const el = document.createElement("div");
  el.className = `toast toast--${variant}`;
  el.innerHTML = `
    <div class="toast__icon"></div>
    <div class="toast__content">${message}</div>
    <button class="toast__close" type="button" aria-label="Fechar notificação">×</button>
  `;

  const close = () => {
    if (!el.parentElement) return;
    if (window.gsap) {
      gsap.to(el, {
        duration: 0.22,
        opacity: 0,
        y: -8,
        onComplete: () => el.remove(),
      });
    } else {
      el.remove();
    }
  };

  el.querySelector(".toast__close")?.addEventListener("click", close);

  stack.appendChild(el);
  if (window.gsap) {
    gsap.from(el, { duration: 0.25, opacity: 0, y: 10 });
  }

  if (timeout > 0) {
    setTimeout(close, timeout);
  }
}

export function showConfirm(message, onConfirm) {
  const stack = document.getElementById("toast-stack");
  if (!stack) return;

  const el = document.createElement("div");
  el.className = "toast toast--confirm";
  el.innerHTML = `
    <div class="toast__icon"></div>
    <div class="toast__content">
      <strong>Confirmar ação</strong>
      <span>${message}</span>
    </div>
    <div class="toast__actions">
      <button type="button" class="btn-toast btn-toast--ghost">Cancelar</button>
      <button type="button" class="btn-toast btn-toast--danger">Excluir</button>
    </div>
  `;

  const close = () => {
    if (!el.parentElement) return;
    if (window.gsap) {
      gsap.to(el, {
        duration: 0.22,
        opacity: 0,
        y: -8,
        onComplete: () => el.remove(),
      });
    } else {
      el.remove();
    }
  };

  const [cancelBtn, confirmBtn] = el.querySelectorAll(".btn-toast");
  cancelBtn?.addEventListener("click", close);
  confirmBtn?.addEventListener("click", () => {
    close();
    if (typeof onConfirm === "function") onConfirm();
  });

  stack.appendChild(el);
  if (window.gsap) {
    gsap.from(el, { duration: 0.25, opacity: 0, y: 10 });
  }
}

export function showMessage(text, success = true) {
  showToast(text, success ? "success" : "error");
}
