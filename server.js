import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = 8080;
const currentDir = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: "1mb" }));
app.use(express.static(currentDir));

app.post("/api/check", async (req, res) => {
  const { url } = req.body || {};

  if (!url || typeof url !== "string") {
    res.status(400).json({ ok: false, message: "URL no válida." });
    return;
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(url);
  } catch {
    res.status(400).json({ ok: false, message: "URL mal formada." });
    return;
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    res.status(400).json({ ok: false, message: "Solo se permiten URLs http o https." });
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(parsedUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "IPTV-Checker/1.0",
        Accept: "application/json,text/plain,*/*",
      },
    });

    const contentType = response.headers.get("content-type") || "";
    const text = await response.text();
    let json = null;

    if (contentType.includes("application/json") && text.trim()) {
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }
    }

    res.json({
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      contentType,
      bodyPreview: text.slice(0, 500),
      userInfo: json?.user_info || null,
    });
  } catch (error) {
    const message = error.name === "AbortError" ? "Tiempo de espera agotado." : error.message;
    res.status(502).json({ ok: false, message });
  } finally {
    clearTimeout(timeout);
  }
});

app.listen(port, () => {
  console.log(`IPTV checker running at http://localhost:${port}`);
});
