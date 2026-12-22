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

// Shows a message in a status element. kind: "", "loading" or "error".
export function setMessage(el, text, kind = "") {
  el.className = kind ? `state state-${kind}` : "state";
  el.textContent = text;
}

// Turns an error from api.js into one readable sentence.
export function formatError(error) {
  const details = error.details;
  if (!details || typeof details !== "object") return error.message;

  const lines = [];
  for (const [field, message] of Object.entries(details)) {
    if (typeof message === "string") lines.push(`${field} ${message}`);
  }
  return lines.length ? `${error.message}: ${lines.join(", ")}` : error.message;
}