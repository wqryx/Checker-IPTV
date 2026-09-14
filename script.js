const jsonInput = document.querySelector("#jsonInput");
const checkButton = document.querySelector("#checkButton");
const clearButton = document.querySelector("#clearButton");
const statusBox = document.querySelector("#status");
const detailsBox = document.querySelector("#details");
const urlsBox = document.querySelector("#urls");

const urlInput = document.querySelector("#urlInput");
const checkUrlsButton = document.querySelector("#checkUrlsButton");
const clearUrlsButton = document.querySelector("#clearUrlsButton");
const urlResultsBox = document.querySelector("#urlResults");

function normalizeBoolean(value) {
  if (value === true || value === "true") {
    return true;
  }

  if (value === false || value === "false") {
    return false;
  }

  return null;
}

function validateConfig(config) {
  const errors = [];
  const ssl = normalizeBoolean(config.ssl);
  const port = Number(config.port);

  if (!config || typeof config !== "object" || Array.isArray(config)) {
    return { errors: ["La entrada debe ser un objeto JSON."], normalized: null };
  }

  if (!config.fqdn || typeof config.fqdn !== "string") {
    errors.push("El campo fqdn es obligatorio y debe ser texto.");
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    errors.push("El campo port debe ser un número válido entre 1 y 65535.");
  }

  if (!config.username || typeof config.username !== "string") {
    errors.push("El campo username es obligatorio y debe ser texto.");
  }

  if (!config.password || typeof config.password !== "string") {
    errors.push("El campo password es obligatorio y debe ser texto.");
  }

  if (ssl === null) {
    errors.push("El campo ssl debe ser true/false o \"true\"/\"false\".");
  }

  return {
    errors,
    normalized: errors.length
      ? null
      : {
          fqdn: config.fqdn.trim().replace(/^https?:\/\//i, "").replace(/\/$/, ""),
          port: String(port),
          username: config.username.trim(),
          password: config.password,
          ssl,
          type: typeof config.type === "string" ? config.type : "",
        },
  };
}

function buildUrls(config) {
  const protocol = config.ssl ? "https" : "http";
  const baseUrl = `${protocol}://${config.fqdn}:${config.port}`;
  const username = encodeURIComponent(config.username);
  const password = encodeURIComponent(config.password);

  return [
    {
      label: "API player_api",
      value: `${baseUrl}/player_api.php?username=${username}&password=${password}`,
    },
    {
      label: "Lista M3U",
      value: `${baseUrl}/get.php?username=${username}&password=${password}&type=m3u_plus&output=ts`,
    },
    {
      label: "EPG XMLTV",
      value: `${baseUrl}/xmltv.php?username=${username}&password=${password}`,
    },
  ];
}

async function testConnection(url, statusElement) {
  statusElement.textContent = "Comprobando...";

  try {
    const response = await fetch("/api/check", {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url }),
    });

    const result = await response.json();

    if (!response.ok) {
      statusElement.textContent = `No se pudo comprobar: ${result.message || `HTTP ${response.status}`}`;
      statusElement.className = "value check-warn";
      return;
    }

    if (result.status === 403) {
      statusElement.textContent = "No funciona: 403 prohibido";
      statusElement.className = "value check-bad";
      return;
    }

    if (!result.ok) {
      statusElement.textContent = `No funciona: HTTP ${result.status}`;
      statusElement.className = "value check-bad";
      return;
    }

    if (result.userInfo) {
      const auth = result.userInfo.auth;
      const status = result.userInfo.status;

      if (auth === 1 || auth === "1") {
        statusElement.textContent = `Funciona: usuario ${status || "activo"}`;
        statusElement.className = "value check-ok";
        return;
      }

      statusElement.textContent = `No funciona: usuario ${status || "sin autorización"}`;
      statusElement.className = "value check-bad";
      return;
    }

    if (result.bodyPreview?.trim()) {
      statusElement.textContent = "Respuesta recibida, revisar contenido";
      statusElement.className = "value check-warn";
      return;
    }

    statusElement.textContent = "No funciona: respuesta vacía";
    statusElement.className = "value check-bad";
  } catch (error) {
    statusElement.textContent = `No se pudo comprobar: ${error.message}`;
    statusElement.className = "value check-warn";
  }
}

function parseInput(value) {
  const trimmed = value.trim();

  if (!trimmed) {
    return { errors: ["Pega al menos una configuración JSON."], configs: [] };
  }

  try {
    const parsed = JSON.parse(trimmed);
    return { errors: [], configs: Array.isArray(parsed) ? parsed : [parsed] };
  } catch (error) {
    const configs = [];
    const errors = [];
    const lines = trimmed.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

    lines.forEach((line, index) => {
      try {
        configs.push(JSON.parse(line));
      } catch (lineError) {
        errors.push(`Línea ${index + 1}: ${lineError.message}`);
      }
    });

    return { errors, configs };
  }
}

function setStatus(type, message) {
  statusBox.className = `status ${type}`;
  statusBox.textContent = message;
}

function renderDetails(results) {
  detailsBox.innerHTML = "";

  results.forEach((result, index) => {
    const row = document.createElement("div");
    row.className = "detail-row";
    row.innerHTML = `<span class="label">Lista ${index + 1}</span><span class="value">${result}</span>`;
    detailsBox.appendChild(row);
  });
}

function renderUrls(groups) {
  urlsBox.className = "urls";
  urlsBox.innerHTML = "";

  groups.forEach((group, index) => {
    const title = document.createElement("div");
    title.className = "detail-row";
    title.innerHTML = `<span class="label">Lista ${index + 1}</span><span class="value">${group.fqdn}:${group.port}</span>`;
    urlsBox.appendChild(title);

    group.urls.forEach((url) => {
      const row = document.createElement("div");
      row.className = "url-row";

      const label = document.createElement("span");
      label.className = "label";
      label.textContent = url.label;

      const value = document.createElement("span");
      value.className = "value";
      value.textContent = url.value;

      const actions = document.createElement("div");
      actions.className = "url-actions";

      const copyButton = document.createElement("button");
      copyButton.className = "copy-button";
      copyButton.type = "button";
      copyButton.textContent = "Copiar";
      copyButton.addEventListener("click", async () => {
        await navigator.clipboard.writeText(url.value);
        copyButton.textContent = "Copiado";
        setTimeout(() => {
          copyButton.textContent = "Copiar";
        }, 1200);
      });

      actions.append(copyButton);

      if (url.label === "API player_api") {
        const checkStatus = document.createElement("span");
        checkStatus.className = "value muted";
        checkStatus.textContent = "Sin comprobar";

        const checkButton = document.createElement("button");
        checkButton.className = "copy-button";
        checkButton.type = "button";
        checkButton.textContent = "Comprobar";
        checkButton.addEventListener("click", () => {
          testConnection(url.value, checkStatus);
        });

        actions.append(checkButton);
        row.append(label, value, checkStatus, actions);
      } else {
        row.append(label, value, actions);
      }

      urlsBox.appendChild(row);
    });
  });
}

function showErrors(errors) {
  setStatus("error", "JSON no válido para formato Xtream.");
  detailsBox.innerHTML = errors.map((error) => `<div class="detail-row"><span class="value">${error}</span></div>`).join("");
  urlsBox.className = "urls muted";
  urlsBox.textContent = "Corrige los errores para generar URLs.";
}

function checkInput() {
  const parsedInput = parseInput(jsonInput.value);

  if (parsedInput.errors.length) {
    showErrors(parsedInput.errors);
    return;
  }

  const validResults = [];
  const invalidResults = [];

  parsedInput.configs.forEach((config, index) => {
    const { errors, normalized } = validateConfig(config);

    if (errors.length) {
      invalidResults.push(`Lista ${index + 1}: ${errors.join(" ")}`);
      return;
    }

    validResults.push({
      fqdn: normalized.fqdn,
      port: normalized.port,
      urls: buildUrls(normalized),
    });
  });

  if (!validResults.length) {
    showErrors(invalidResults);
    return;
  }

  setStatus("ok", `${validResults.length} con formato correcto, ${invalidResults.length} con formato incorrecto.`);
  renderDetails([
    ...validResults.map((result) => `Formato correcto: ${result.fqdn}:${result.port}`),
    ...invalidResults.map((result) => `Formato incorrecto: ${result}`),
  ]);
  renderUrls(validResults);
}

clearButton.addEventListener("click", () => {
  jsonInput.value = "";
  statusBox.className = "status muted";
  statusBox.textContent = "Esperando validación...";
  detailsBox.innerHTML = "";
  urlsBox.className = "urls muted";
  urlsBox.textContent = "Cuando el formato sea correcto, aquí aparecerán las comprobaciones y URLs.";
});

checkButton.addEventListener("click", checkInput);

function parseUrls(value) {
  const trimmed = value.trim();

  if (!trimmed) {
    return { errors: ["Pega al menos una URL."], urls: [] };
  }

  const lines = trimmed.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const validUrls = [];
  const errors = [];

  lines.forEach((line, index) => {
    try {
      const url = new URL(line);
      if (!["http:", "https:"].includes(url.protocol)) {
        errors.push(`Línea ${index + 1}: Solo se permiten URLs http o https.`);
      } else {
        validUrls.push(line);
      }
    } catch {
      errors.push(`Línea ${index + 1}: URL no válida.`);
    }
  });

  return { errors, urls: validUrls };
}

function renderUrlResults(results) {
  urlResultsBox.className = "url-results";
  urlResultsBox.innerHTML = "";

  results.forEach((result, index) => {
    const row = document.createElement("div");
    row.className = "url-result-row";

    const label = document.createElement("div");
    label.className = "url-label";
    label.textContent = `URL ${index + 1}`;

    const urlDisplay = document.createElement("div");
    urlDisplay.className = "url-display";
    urlDisplay.textContent = result.url;

    const status = document.createElement("div");
    status.className = "url-status muted";
    status.textContent = "Pendiente";

    const checkButton = document.createElement("button");
    checkButton.className = "copy-button";
    checkButton.type = "button";
    checkButton.textContent = "Comprobar";
    checkButton.addEventListener("click", () => {
      testConnection(result.url, status);
    });

    row.append(label, urlDisplay, status, checkButton);
    urlResultsBox.appendChild(row);
  });
}

function checkUrls() {
  const parsed = parseUrls(urlInput.value);

  if (parsed.errors.length && parsed.urls.length === 0) {
    urlResultsBox.className = "url-results muted";
    urlResultsBox.innerHTML = parsed.errors.map((error) => `<div class="detail-row"><span class="value">${error}</span></div>`).join("");
    return;
  }

  if (parsed.urls.length === 0) {
    urlResultsBox.className = "url-results muted";
    urlResultsBox.textContent = "No se encontraron URLs válidas.";
    return;
  }

  const results = parsed.urls.map((url) => ({ url }));
  renderUrlResults(results);
}

clearUrlsButton.addEventListener("click", () => {
  urlInput.value = "";
  urlResultsBox.className = "url-results muted";
  urlResultsBox.textContent = "Los resultados de las comprobaciones aparecerán aquí.";
});

checkUrlsButton.addEventListener("click", checkUrls);
