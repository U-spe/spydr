export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Spydr-Key");

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  if (req.method !== "GET") {
    return res.status(405).json({
      status: false,
      error: "Method not allowed."
    });
  }

  const videoId = String(req.query.vid || "").trim();

  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
    return res.status(400).json({
      status: false,
      error: videoId ? "Invalid video id." : "Missing video id."
    });
  }

  const server = String(process.env.YT_CONVERTER_SERVER || "").replace(/\/$/, "");

  if (!server) {
    return res.status(500).json({
      status: false,
      error: "YT_CONVERTER_SERVER is not configured."
    });
  }

  let proxyOrigin;

  try {
    proxyOrigin = new URL(server);
    if (proxyOrigin.protocol !== "https:" && proxyOrigin.protocol !== "http:") {
      throw new Error("Unsupported protocol");
    }
  } catch {
    return res.status(500).json({
      status: false,
      error: "YT_CONVERTER_SERVER must be a valid HTTP or HTTPS URL."
    });
  }

  try {
    const response = await fetch(
      new URL(`/api?vid=${encodeURIComponent(videoId)}`, proxyOrigin),
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          "X-Spydr-Key": String(req.headers?.["x-spydr-key"] || "")
        }
      }
    );

    const text = await response.text();
    let payload;

    try {
      payload = JSON.parse(text);
    } catch {
      return res.status(502).json({
        status: false,
        error: "Converter returned invalid JSON."
      });
    }

    // Keep signed media requests on the Worker proxy too.
    // Only the path and signed query string are reused from the backend response.
    if (payload?.status && payload.url) {
      try {
        const mediaURL = new URL(payload.url, proxyOrigin);
        payload.url = new URL(
          mediaURL.pathname + mediaURL.search,
          proxyOrigin
        ).toString();
      } catch {
        return res.status(502).json({
          status: false,
          error: "Converter returned an invalid media URL."
        });
      }
    }

    return res.status(response.status).json(payload);
  } catch (error) {
    console.error("YT converter proxy error:", error);

    return res.status(502).json({
      status: false,
      error: "Converter server is unavailable."
    });
  }
}
