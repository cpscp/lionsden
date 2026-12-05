// Lion's Den — notificações push (Web Push, sem custos).
// As subscrições e o par de chaves VAPID ficam num Durable Object (SQLite,
// incluído no plano gratuito da Cloudflare). O envio é pedido pelo GitHub
// Actions ("Relógio de jogo"), autenticado com o token OIDC do próprio
// GitHub — não há segredos partilhados para gerir.

const REPO = "cpscp/lionsden";
const AUDIENCE = "lionsden-push";
const CONTACT = "mailto:carlospereira7071@gmail.com";
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com|push\.api\.chromium\.org)$/;

const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); s += "=".repeat((4 - s.length % 4) % 4); return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const concat = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Cache-Control": "no-store" };
const json = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json;charset=UTF-8" } });

async function sha256hex(s) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function hkdf(salt, ikm, info, len) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, len * 8));
}

// RFC 8291 (aes128gcm)
export async function encryptPayload(sub, payload) {
  const uaPub = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const asKeys = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", asKeys.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, asKeys.privateKey, 256));
  const ikm = await hkdf(auth, shared, concat(enc.encode("WebPush: info\0"), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, concat(enc.encode(payload), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return concat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}

async function vapidHeader(endpoint, vapid) {
  const aud = new URL(endpoint).origin;
  const h = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const c = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: CONTACT })));
  const key = await crypto.subtle.importKey("jwk", vapid.privateJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(h + "." + c));
  return `vapid t=${h}.${c}.${b64u(sig)}, k=${vapid.publicKey}`;
}

let JWKS = null, JWKS_AT = 0;
async function verifyGithubOidc(token) {
  const [h, p, s] = String(token || "").split(".");
  if (!s) throw new Error("token");
  const header = JSON.parse(new TextDecoder().decode(unb64u(h)));
  const claims = JSON.parse(new TextDecoder().decode(unb64u(p)));
  if (claims.iss !== "https://token.actions.githubusercontent.com") throw new Error("iss");
  if (claims.aud !== AUDIENCE) throw new Error("aud");
  if (claims.repository !== REPO) throw new Error("repo");
  if (!(claims.exp > Date.now() / 1000)) throw new Error("exp");
  if (!JWKS || Date.now() - JWKS_AT > 3600e3) {
    JWKS = (await (await fetch("https://token.actions.githubusercontent.com/.well-known/jwks")).json()).keys;
    JWKS_AT = Date.now();
  }
  const jwk = JWKS.find(k => k.kid === header.kid);
  if (!jwk) throw new Error("kid");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, unb64u(s), enc.encode(h + "." + p));
  if (!ok) throw new Error("sig");
  return claims;
}

export class PushHub {
  constructor(state) { this.storage = state.storage; }

  async vapid() {
    let v = await this.storage.get("vapid");
    if (!v) {
      const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
      v = { privateJwk: await crypto.subtle.exportKey("jwk", kp.privateKey), publicKey: b64u(await crypto.subtle.exportKey("raw", kp.publicKey)) };
      await this.storage.put("vapid", v);
    }
    return v;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const op = url.pathname.split("/").pop();
    if (op === "key") return json({ publicKey: (await this.vapid()).publicKey });
    const body = request.method === "POST" ? await request.json().catch(() => ({})) : {};

    if (op === "subscribe") {
      const sub = body.subscription || {};
      let host = "";
      try { host = new URL(sub.endpoint).hostname; } catch {}
      if (!PUSH_HOSTS.test(host) || !sub.keys?.p256dh || !sub.keys?.auth || JSON.stringify(sub).length > 2000) return json({ error: "invalid_subscription" }, 400);
      const prefs = { goals: body.prefs?.goals !== false, match: body.prefs?.match !== false };
      await this.storage.put("sub:" + await sha256hex(sub.endpoint), { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth }, prefs, at: Date.now() });
      return json({ ok: true });
    }
    if (op === "unsubscribe") {
      if (body.endpoint) await this.storage.delete("sub:" + await sha256hex(body.endpoint));
      return json({ ok: true });
    }
    if (op === "send" || op === "stats") {
      try { await verifyGithubOidc((request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "")); }
      catch (e) { return json({ error: "unauthorized", why: String(e.message || e) }, 401); }
      const subs = await this.storage.list({ prefix: "sub:" });
      if (op === "stats") return json({ subscribers: subs.size });
      const kind = body.kind === "goal" ? "goals" : "match";
      const payload = JSON.stringify({ title: String(body.title || "Lion's Den").slice(0, 120), body: String(body.body || "").slice(0, 300), url: String(body.url || "/"), tag: String(body.tag || "ld"), kind });
      const vapid = await this.vapid();
      let sent = 0, gone = 0, failed = 0;
      const jobs = [];
      for (const [k, sub] of subs) {
        if (sub.prefs && sub.prefs[kind] === false) continue;
        jobs.push((async () => {
          try {
            const r = await fetch(sub.endpoint, {
              method: "POST",
              headers: { "Authorization": await vapidHeader(sub.endpoint, vapid), "TTL": "1800", "Urgency": "high", "Topic": String(body.tag || "ld").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream" },
              body: await encryptPayload(sub, payload)
            });
            if (r.status === 404 || r.status === 410) { gone++; await this.storage.delete(k); }
            else if (r.ok) sent++;
            else failed++;
          } catch { failed++; }
        })());
        if (jobs.length >= 40) { await Promise.all(jobs.splice(0)); }
      }
      await Promise.all(jobs);
      return json({ sent, gone, failed, subscribers: subs.size - gone });
    }
    return json({ error: "not_found" }, 404);
  }
}

export async function handlePush(request, env) {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  const stub = env.PUSH.get(env.PUSH.idFromName("lionsden"));
  return stub.fetch(request);
}
