var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/index.js
var HARI = 86400;
var UMUR_SESI = 180 * HARI;
var COOKIE = "pd_s";
var KUNCI_OK = /^(fb|fbb|fbp|fbr):[\w\/\-.]{1,160}$/;
var json = /* @__PURE__ */ __name((d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...h } }), "json");
function ambilCookie(req, nama) {
  const c = req.headers.get("cookie") || "";
  const m = c.match(new RegExp("(?:^|;\\s*)" + nama + "=([^;]+)"));
  return m ? decodeURIComponent(m[1]) : null;
}
__name(ambilCookie, "ambilCookie");
var setCookie = /* @__PURE__ */ __name((v, umur) => `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${umur}`, "setCookie");
function b64url(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
__name(b64url, "b64url");
var jwksCache = null;
var jwksWaktu = 0;
async function kunciGoogle() {
  if (jwksCache && Date.now() - jwksWaktu < 36e5) return jwksCache;
  const r = await fetch("https://www.googleapis.com/oauth2/v3/certs");
  if (!r.ok) throw new Error("jwks");
  jwksCache = (await r.json()).keys;
  jwksWaktu = Date.now();
  return jwksCache;
}
__name(kunciGoogle, "kunciGoogle");
async function periksaTokenGoogle(token, clientId) {
  const bag = token.split(".");
  if (bag.length !== 3) throw new Error("format");
  const kepala = JSON.parse(new TextDecoder().decode(b64url(bag[0])));
  const isi = JSON.parse(new TextDecoder().decode(b64url(bag[1])));
  if (kepala.alg !== "RS256") throw new Error("alg");
  let jwk = (await kunciGoogle()).find((k) => k.kid === kepala.kid);
  if (!jwk) {
    jwksCache = null;
    jwk = (await kunciGoogle()).find((k) => k.kid === kepala.kid);
  }
  if (!jwk) throw new Error("kid");
  const kunci = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const sah = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", kunci, b64url(bag[2]), new TextEncoder().encode(bag[0] + "." + bag[1]));
  if (!sah) throw new Error("tanda tangan");
  const kini = Math.floor(Date.now() / 1e3);
  if (isi.aud !== clientId) throw new Error("aud");
  if (isi.iss !== "accounts.google.com" && isi.iss !== "https://accounts.google.com") throw new Error("iss");
  if (!(isi.exp > kini - 60)) throw new Error("exp");
  if (!isi.sub) throw new Error("sub");
  return isi;
}
__name(periksaTokenGoogle, "periksaTokenGoogle");
function tokenAcak() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}
__name(tokenAcak, "tokenAcak");
async function penggunaDariSesi(req, env) {
  const t = ambilCookie(req, COOKIE);
  if (!t || !/^[0-9a-f]{64}$/.test(t)) return null;
  const r = await env.DB.prepare(
    "SELECT p.sub, p.email, p.nama, p.foto FROM sesi s JOIN pengguna p ON p.sub = s.sub WHERE s.token = ? AND s.kedaluwarsa > ?"
  ).bind(t, Math.floor(Date.now() / 1e3)).first();
  return r ? { ...r, token: t } : null;
}
__name(penggunaDariSesi, "penggunaDariSesi");
var asalSah = /* @__PURE__ */ __name((req, url) => {
  const o = req.headers.get("origin");
  return !o || o === url.origin;
}, "asalSah");
async function api(req, env, url) {
  const p = url.pathname;
  const m = req.method;
  if (p === "/api/konfig") return json({ clientId: env.GOOGLE_CLIENT_ID || "" }, 200, { "cache-control": "public, max-age=300" });
  if (m !== "GET" && !asalSah(req, url)) return json({ galat: "asal" }, 403);
  if (p === "/api/masuk" && m === "POST") {
    if (!env.GOOGLE_CLIENT_ID) return json({ galat: "Login Google belum diaktifkan." }, 503);
    let d;
    try {
      d = await req.json();
    } catch {
      return json({ galat: "data" }, 400);
    }
    let isi;
    try {
      isi = await periksaTokenGoogle(String(d.credential || ""), env.GOOGLE_CLIENT_ID);
    } catch (e) {
      return json({ galat: "Token Google tidak sah." }, 401);
    }
    const kini = Math.floor(Date.now() / 1e3);
    const token = tokenAcak();
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO pengguna (sub, email, nama, foto, dibuat, terakhir) VALUES (?1, ?2, ?3, ?4, ?5, ?5) ON CONFLICT(sub) DO UPDATE SET email = ?2, nama = ?3, foto = ?4, terakhir = ?5"
      ).bind(isi.sub, isi.email || "", isi.name || "", isi.picture || "", kini),
      env.DB.prepare("INSERT INTO sesi (token, sub, kedaluwarsa) VALUES (?, ?, ?)").bind(token, isi.sub, kini + UMUR_SESI),
      env.DB.prepare("DELETE FROM sesi WHERE kedaluwarsa < ?").bind(kini)
    ]);
    return json({ sub: isi.sub, email: isi.email || "", nama: isi.name || "", foto: isi.picture || "" }, 200, { "set-cookie": setCookie(token, UMUR_SESI) });
  }
  const u = await penggunaDariSesi(req, env);
  if (p === "/api/keluar" && m === "POST") {
    if (u) await env.DB.prepare("DELETE FROM sesi WHERE token = ?").bind(u.token).run();
    return json({ ok: true }, 200, { "set-cookie": setCookie("", 0) });
  }
  if (!u) return json({ galat: "belum masuk" }, 401);
  if (p === "/api/saya" && m === "GET") return json({ sub: u.sub, email: u.email, nama: u.nama, foto: u.foto });
  if (p === "/api/riwayat" && m === "GET") {
    const { results } = await env.DB.prepare("SELECT kunci, nilai, waktu FROM riwayat WHERE sub = ?").bind(u.sub).all();
    const items = {};
    for (const r of results) items[r.kunci] = { v: r.nilai, t: r.waktu };
    return json({ items });
  }
  if (p === "/api/riwayat" && m === "POST") {
    let d;
    try {
      d = await req.json();
    } catch {
      return json({ galat: "data" }, 400);
    }
    const items = d && typeof d.items === "object" ? d.items : {};
    const stmt = env.DB.prepare(
      "INSERT INTO riwayat (sub, kunci, nilai, waktu) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(sub, kunci) DO UPDATE SET nilai = ?3, waktu = ?4 WHERE ?4 > riwayat.waktu"
    );
    const q = [];
    for (const [k, x] of Object.entries(items).slice(0, 400)) {
      if (!KUNCI_OK.test(k) || !x || typeof x.t !== "number") continue;
      const v = x.v == null ? null : String(x.v).slice(0, 8e3);
      q.push(stmt.bind(u.sub, k, v, Math.floor(x.t)));
    }
    if (q.length) await env.DB.batch(q);
    return json({ ok: true, n: q.length });
  }
  if (p === "/api/hapus-akun" && m === "POST") {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM riwayat WHERE sub = ?").bind(u.sub),
      env.DB.prepare("DELETE FROM sesi WHERE sub = ?").bind(u.sub),
      env.DB.prepare("DELETE FROM pengguna WHERE sub = ?").bind(u.sub)
    ]);
    return json({ ok: true }, 200, { "set-cookie": setCookie("", 0) });
  }
  return json({ galat: "tidak ditemukan" }, 404);
}
__name(api, "api");
var src_default = {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        return await api(req, env, url);
      } catch (e) {
        return json({ galat: "server" }, 500);
      }
    }
    return env.ASSETS.fetch(req);
  }
};

// ../../../tmp/wr/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../tmp/wr/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-UEncxd/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// ../../../tmp/wr/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-UEncxd/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
