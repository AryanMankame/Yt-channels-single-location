// Remembers his name and coat. In this browser at once, and with the person's
// own private data on claude.ai, so that he is the same dog on every device.
const KEY = "digital-dog", PAUSE = 700;
const soon = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("no answer")), ms))]);

/** `onFound` is called with what was saved, once from this browser and perhaps again from the account. */
export function keeper(onFound) {
  let data = {}, doc = null, read = false, busy = false, timer = 0;
  try { data = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {}; } catch { data = {}; }
  // `unsent` stays in this browser until the account has it, so that closing the page too soon loses nothing.
  let unsent = Boolean(data.unsent);
  const local = () => { try { localStorage.setItem(KEY, JSON.stringify({ name: data.name, coat: data.coat, ...(unsent && { unsent }) })); } catch { /* not allowed here */ } };
  if (data.name || data.coat) onFound(data);

  const looked = (async () => {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]), id = db && user && (await user.id());
    if (!id) return;
    doc = db.doc(`data/users/${id}/dog`);
    const snap = await soon(doc.get(), 10000);
    if (snap.exists && !unsent) { const { name, coat } = snap.data(); data = { name, coat }; local(); onFound(data); }
    read = snap.exists || !snap.metadata?.fromCache; if (unsent) write();
  })().catch(() => { /* stays with what this browser knows */ });

  // One at a time, and only when the typing has stopped.
  function later() { clearTimeout(timer); timer = setTimeout(write, PAUSE); }
  async function write() {
    clearTimeout(timer); if (!doc || !read || busy || !unsent) return;
    const sent = { name: data.name ?? "", coat: data.coat ?? "golden" };
    busy = true; try { await doc.set(sent); if (sent.name === (data.name ?? "") && sent.coat === (data.coat ?? "golden")) unsent = false; local(); } catch { /* this browser still has it */ busy = false; return; }
    busy = false; if (unsent) later();
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) write(); });
  return { looked, save(next) { const n = { ...data, ...next }; if (n.name === data.name && n.coat === data.coat) return; data = n; unsent = true; local(); later(); } };
}
