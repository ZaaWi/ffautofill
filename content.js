const STORAGE_DEFAULT = "easy_cache_default_code";
const STORAGE_CONFIG_URL = "easy_cache_config_url";
const STORAGE_CONFIG_PREFIX = "easy_cache_config_prefix";
const STORAGE_SOURCE_SELECTOR = "easy_cache_source_selector";
const STORAGE_TARGET_SELECTOR = "easy_cache_target_selector";

function getDefaultUserCode() {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_DEFAULT], (data) => {
      resolve((data[STORAGE_DEFAULT] || "").trim());
    });
  });
}

function getConfig() {
  return new Promise((resolve) => {
    chrome.storage.local.get(
      [
        STORAGE_CONFIG_URL,
        STORAGE_CONFIG_PREFIX,
        STORAGE_SOURCE_SELECTOR,
        STORAGE_TARGET_SELECTOR
      ],
      (data) => {
        resolve({
          cacheUrl: (data[STORAGE_CONFIG_URL] || "").trim(),
          keyPrefix: (data[STORAGE_CONFIG_PREFIX] || "").trim(),
          sourceSelector: (data[STORAGE_SOURCE_SELECTOR] || "").trim(),
          targetSelector: (data[STORAGE_TARGET_SELECTOR] || "").trim()
        });
      }
    );
  });
}

async function fetchCacheInfo(cacheUrl, key) {
  const url = new URL(cacheUrl);
  url.searchParams.set("key", key);

  const res = await fetch(url.toString(), {
    method: "GET",
    credentials: "include"
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch (_) {
    return { raw: text };
  }
}

function extractValue(data) {
  if (!data) return "";

  if (data.value) {
    try {
      const inner = JSON.parse(data.value);
      if (inner && typeof inner.k === "string") return inner.k;
      if (inner && inner.v && inner.v.length > 1) return String(inner.v[1]);
    } catch (_) {
      return String(data.value);
    }
    return String(data.value);
  }

  if (data.raw) return String(data.raw);
  return "";
}

async function runFetch() {
  const { cacheUrl, keyPrefix, sourceSelector, targetSelector } = await getConfig();
  if (!cacheUrl) {
    throw new Error("Missing cache URL. Open extension popup and save config.");
  }
  if (!keyPrefix) {
    throw new Error("Missing key prefix. Open extension popup and save config.");
  }
  if (!sourceSelector) {
    throw new Error("Missing source selector. Open extension popup and save config.");
  }
  if (!targetSelector) {
    throw new Error("Missing target selector. Open extension popup and save config.");
  }

  let sourceEl;
  let targetEl;

  try {
    sourceEl = document.querySelector(sourceSelector);
    targetEl = document.querySelector(targetSelector);
  } catch (_) {
    throw new Error("Invalid CSS selector in config.");
  }

  if (!sourceEl) {
    throw new Error(`Source field not found: ${sourceSelector}`);
  }
  if (!targetEl) {
    throw new Error(`Target field not found: ${targetSelector}`);
  }

  const rawKey = (sourceEl.value || "").trim();
  if (!rawKey) {
    throw new Error("Source field is empty.");
  }
  const key = keyPrefix + rawKey;

  const data = await fetchCacheInfo(cacheUrl, key);
  const value = extractValue(data);
  if (!value) {
    throw new Error("No value found in response.");
  }

  targetEl.value = value;
  targetEl.dispatchEvent(new Event("input", { bubbles: true }));
  targetEl.dispatchEvent(new Event("change", { bubbles: true }));
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== "EASY_CACHE_RUN") return;
  runFetch()
    .then(() => sendResponse({ ok: true }))
    .catch((err) =>
      sendResponse({ ok: false, error: err.message || "Request failed" })
    );
  return true;
});

document.addEventListener("dblclick", async (e) => {
  const target = e.target;
  if (!(target instanceof HTMLElement)) return;

  const { sourceSelector, targetSelector } = await getConfig();
  if (!sourceSelector || !targetSelector) return;

  try {
    if (target.matches(targetSelector)) {
      e.preventDefault();
      runFetch().catch(() => {});
      return;
    }

    if (target.matches(sourceSelector)) {
      e.preventDefault();
      const code = await getDefaultUserCode();
      if (!code) return;
      target.value = code;
      target.dispatchEvent(new Event("input", { bubbles: true }));
      target.dispatchEvent(new Event("change", { bubbles: true }));
    }
  } catch (_) {
    // Ignore invalid selector configuration for dblclick shortcut path.
  }
});
