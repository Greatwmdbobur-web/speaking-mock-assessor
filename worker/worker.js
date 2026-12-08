// AIspeak.uz scoring proxy: a Cloudflare Worker (free plan) that keeps the AI key secret.
// The website sends {prompt, json} and gets back {text}. The key never reaches the browser.
//
// Settings (Cloudflare dashboard > Worker > Settings > Variables and Secrets):
//   OPENAI_API_KEY  secret   OpenAI key (paid, very cheap)            -> provider "openai"
//   GEMINI_API_KEY  secret   Google AI Studio key (has a free tier)   -> provider "gemini"
//   GROQ_API_KEY    secret   Groq key (has a free tier)               -> provider "groq"
//   PROVIDER        text     optional: openai | gemini | groq. If empty, the first key found is used.
//   MODEL           text     optional: model id. Defaults are below.
//   ALLOWED_ORIGINS text     optional: comma list of sites allowed to call this Worker.
//
// Swapping provider = add that provider's key and set PROVIDER. No website change is needed.

const PROVIDERS = {
  openai: { url: "https://api.openai.com/v1/chat/completions", key: "OPENAI_API_KEY", model: "gpt-4o-mini" },
  gemini: { url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", key: "GEMINI_API_KEY", model: "gemini-2.5-flash" },
  groq:   { url: "https://api.groq.com/openai/v1/chat/completions", key: "GROQ_API_KEY", model: "llama-3.3-70b-versatile" },
};

const DEFAULT_ORIGINS = "https://greatwmdbobur-web.github.io,http://localhost:8000,http://127.0.0.1:8000";
const MAX_PROMPT = 40000;          // characters; a full mock test is about 10-15k
const PER_IP_PER_MINUTE = 4;        // simple abuse guard (per Worker instance, best effort)
const hits = new Map();

function pickProvider(env) {
  const name = (env.PROVIDER || "").toLowerCase().trim();
  if (name && PROVIDERS[name] && env[PROVIDERS[name].key]) return [name, PROVIDERS[name]];
  for (const [n, p] of Object.entries(PROVIDERS)) if (env[p.key]) return [n, p];
  return [null, null];
}

function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).split(",").map(s => s.trim()).filter(Boolean);
  const ok = allowed.includes("*") || allowed.includes(origin);
  return {
    ok,
    headers: {
      "Access-Control-Allow-Origin": ok ? origin || "*" : allowed[0],
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "content-type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
    },
  };
}

function reply(body, status, headers) {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, "content-type": "application/json; charset=utf-8" } });
}

function limited(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 60000);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > PER_IP_PER_MINUTE;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const c = cors(origin, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: c.headers });

    const [name, p] = pickProvider(env);
    if (request.method === "GET") {
      // Health check: open the Worker URL in a browser to see if it is set up.
      return reply({ ok: !!p, provider: name, model: p ? env.MODEL || p.model : null,
        message: p ? "AIspeak scoring proxy is ready." : "No API key set. Add OPENAI_API_KEY (or GEMINI_API_KEY / GROQ_API_KEY) as a secret." }, 200, c.headers);
    }
    if (request.method !== "POST") return reply({ error: "Use POST" }, 405, c.headers);
    if (!c.ok) return reply({ error: "This site is not allowed", code: "not_granted" }, 403, c.headers);
    if (!p) return reply({ error: "Server has no API key", code: "no_key" }, 500, c.headers);
    if (limited(request.headers.get("CF-Connecting-IP") || "?")) return reply({ error: "Too many requests", code: "rate_limited" }, 429, c.headers);

    let body;
    try { body = await request.json(); } catch { return reply({ error: "Bad JSON" }, 400, c.headers); }
    const prompt = typeof body.prompt === "string" ? body.prompt : "";
    if (!prompt) return reply({ error: "Empty prompt" }, 400, c.headers);
    if (prompt.length > MAX_PROMPT) return reply({ error: "Prompt too long" }, 413, c.headers);

    const req = {
      model: env.MODEL || p.model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
    };
    if (body.json) req.response_format = { type: "json_object" };

    let r, data;
    try {
      r = await fetch(p.url, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer " + env[p.key] },
        body: JSON.stringify(req),
      });
      data = await r.json().catch(() => ({}));
    } catch (e) {
      return reply({ error: "AI provider unreachable" }, 502, c.headers);
    }
    if (!r.ok) {
      const msg = (data && data.error && (data.error.message || data.error)) || "AI provider error " + r.status;
      const code = r.status === 429 ? "rate_limited" : r.status === 401 || r.status === 403 ? "server_key" : "provider_error";
      return reply({ error: String(msg).slice(0, 300), code }, r.status === 429 ? 429 : 502, c.headers);
    }
    const text = data?.choices?.[0]?.message?.content || "";
    return reply({ text, provider: name, model: req.model }, 200, c.headers);
  },
};
