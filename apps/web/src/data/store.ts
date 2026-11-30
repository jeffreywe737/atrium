

/* ---------- storage (every access guarded) ---------- */
export const store = {
  get<T = any>(k: string, d?: T, ses = false): T { try { const v = (ses ? sessionStorage : localStorage).getItem('atrium.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k: string, v: unknown, ses = false): boolean { try { (ses ? sessionStorage : localStorage).setItem('atrium.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k: string): void { try { localStorage.removeItem('atrium.' + k); sessionStorage.removeItem('atrium.' + k); } catch (e) { } },
};
/* Not real security: a one-way hash so plain passwords never sit in localStorage of this prototype. */
export async function hashPw(pw) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('atrium:' + pw)); return 'sha256:' + [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h = 2166136261; for (const c of 'atrium:' + pw) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return 'fnv:' + (h >>> 0).toString(16); }
}
