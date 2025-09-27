export const config = { runtime: "edge" };

export default async function handler(req: Request) {
  try {
    if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });

    const { code, format = "png" } = await req.json().catch(() => ({}));
    if (!code || typeof code !== "string") {
      return new Response('Missing "code" (@startuml...@enduml)', { status: 400 });
    }

    const fmt = format === "svg" ? "svg" : "png";
    const upstream = await fetch(`https://kroki.io/plantuml/${fmt}`, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: code
    });

    if (!upstream.ok) {
      // upstream likely returns a text error; forward it
      const text = await upstream.text().catch(() => "Upstream error");
      return new Response(text, {
        status: upstream.status,
        headers: { "Content-Type": "text/plain" }
      });
    }

    // For successful responses, forward the raw bytes (ArrayBuffer) which
    // is compatible with the Edge runtime Response body.
    const body = await upstream.arrayBuffer();
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": fmt === "png" ? "image/png" : "image/svg+xml",
        "Cache-Control": "no-store"
      }
    });
  } catch (e: any) {
    return new Response(`Proxy error: ${e?.message || e}`, { status: 500 });
  }
}
