export function showLoading(el, message = "Loading…") {
  const p = document.createElement("p");
  p.className = "state state-loading";
  p.setAttribute("role", "status");
  p.textContent = message;
  el.replaceChildren(p);
}

export function showError(el, message) {
  const p = document.createElement("p");
  p.className = "state state-error";
  p.setAttribute("role", "alert");
  p.textContent = message;
  el.replaceChildren(p);
}

export function showContent(el, node) {
  el.replaceChildren(node);
}