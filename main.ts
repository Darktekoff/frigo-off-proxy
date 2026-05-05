// Proxy minimal Deno Deploy → OpenFoodFacts API.
// Contourne le blocage CF Workers → OFF (HTTP 525 SSL handshake).
//
// Routes:
//   GET /off/<barcode>   → forward https://world.openfoodfacts.org/api/v2/product/<barcode>.json
//   GET /healthz         → "ok"
//
// Sécurité légère: on accepte un token optionnel via header X-Proxy-Token
// (set via env PROXY_TOKEN dans Deno Deploy). Si non défini côté serveur,
// l'auth est désactivée.

const PROXY_TOKEN = Deno.env.get("PROXY_TOKEN") ?? "";

Deno.serve(async (req) => {
  const url = new URL(req.url);

  if (url.pathname === "/healthz") {
    return new Response("ok", { status: 200 });
  }

  const m = url.pathname.match(/^\/off\/(\d{6,14})$/);
  if (!m) {
    return new Response("usage: GET /off/<barcode>", { status: 400 });
  }

  if (PROXY_TOKEN) {
    const got = req.headers.get("x-proxy-token");
    if (got !== PROXY_TOKEN) {
      return new Response("forbidden", { status: 403 });
    }
  }

  const barcode = m[1];
  const target = `https://world.openfoodfacts.org/api/v2/product/${barcode}.json`;

  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 8000);

  try {
    const upstream = await fetch(target, {
      headers: {
        "User-Agent": "FrigoSmart-Proxy/1.0 (https://github.com/Darkmoka/super-frigo)",
        "Accept": "application/json",
      },
      signal: ctrl.signal,
    });
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 502, headers: { "Content-Type": "application/json" } },
    );
  } finally {
    clearTimeout(timeout);
  }
});
