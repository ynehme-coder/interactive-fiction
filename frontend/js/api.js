// Usage:
//   await api("/stories")
//   await api("/stories", { method: "POST", body: { title: "My story" } })
//   await api("/choices/5", { method: "DELETE" })   // returns null (204)
export async function api(path, { method = "GET", body } = {}) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`/api${path}`, options);
  } catch {
    // fetch only rejects when the network itself fails
    throw new Error("Cannot reach the server. Is it running?");
  }

  // 204 No Content has no body, so do not try to parse it
  if (res.status === 204) return null;

  let data = null;
  try {
    data = await res.json();
  } catch {
    // the body was not JSON (for example an HTML error page)
  }

  // fetch does NOT reject on 404 or 500, so check ok explicitly
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.details = data?.details;
    throw err;
  }

  return data;
}