const statusEl = document.getElementById("status");
const codesListEl = document.getElementById("codesList");
const newCodeEl = document.getElementById("newCode");
const configUrlEl = document.getElementById("configUrl");
const configPrefixEl = document.getElementById("configPrefix");
const sourceSelectorEl = document.getElementById("sourceSelector");
const targetSelectorEl = document.getElementById("targetSelector");

const STORAGE_KEY = "easy_cache_user_codes";
const STORAGE_DEFAULT = "easy_cache_default_code";
const STORAGE_CONFIG_URL = "easy_cache_config_url";
const STORAGE_CONFIG_PREFIX = "easy_cache_config_prefix";
const STORAGE_SOURCE_SELECTOR = "easy_cache_source_selector";
const STORAGE_TARGET_SELECTOR = "easy_cache_target_selector";

function setStatus(msg) {
  statusEl.textContent = msg;
}

function readStorage() {
  return new Promise((resolve) => {
    chrome.storage.local.get(
      [
        STORAGE_KEY,
        STORAGE_DEFAULT,
        STORAGE_CONFIG_URL,
        STORAGE_CONFIG_PREFIX,
        STORAGE_SOURCE_SELECTOR,
        STORAGE_TARGET_SELECTOR
      ],
      (data) => {
        resolve({
          codes: Array.isArray(data[STORAGE_KEY]) ? data[STORAGE_KEY] : [],
          defaultCode: data[STORAGE_DEFAULT] || "",
          cacheUrl: data[STORAGE_CONFIG_URL] || "",
          keyPrefix: data[STORAGE_CONFIG_PREFIX] || "",
          sourceSelector: data[STORAGE_SOURCE_SELECTOR] || "",
          targetSelector: data[STORAGE_TARGET_SELECTOR] || ""
        });
      }
    );
  });
}

function writeStorage(partial) {
  return new Promise((resolve) => {
    chrome.storage.local.set(partial, () => resolve());
  });
}

function renderCodes(codes, defaultCode) {
  codesListEl.textContent = "";
  if (codes.length === 0) {
    const empty = document.createElement("div");
    empty.textContent = "No codes yet.";
    codesListEl.appendChild(empty);
    return;
  }

  for (const code of codes) {
    const row = document.createElement("div");
    row.className = "codeRow";

    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "defaultCode";
    radio.checked = code === defaultCode;
    radio.addEventListener("change", async () => {
      await writeStorage({
        [STORAGE_KEY]: codes,
        [STORAGE_DEFAULT]: code
      });
      setStatus("Default user code updated.");
    });

    const value = document.createElement("div");
    value.className = "codeValue";
    value.textContent = code;

    const del = document.createElement("button");
    del.className = "delBtn";
    del.textContent = "Del";
    del.addEventListener("click", async () => {
      const nextCodes = codes.filter((c) => c !== code);
      const nextDefault =
        code === defaultCode ? (nextCodes[0] || "") : defaultCode;
      await writeStorage({
        [STORAGE_KEY]: nextCodes,
        [STORAGE_DEFAULT]: nextDefault
      });
      renderCodes(nextCodes, nextDefault);
      setStatus("Deleted.");
    });

    row.appendChild(radio);
    row.appendChild(value);
    row.appendChild(del);
    codesListEl.appendChild(row);
  }
}

async function runFetch() {
  setStatus("Working...");

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) {
    setStatus("No active tab found.");
    return;
  }

  try {
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: "EASY_CACHE_RUN"
    });
    if (!response || response.ok !== true) {
      setStatus(response && response.error ? response.error : "Unknown error.");
      return;
    }
    setStatus("Done. Value filled.");
  } catch (err) {
    setStatus("Failed: " + err.message);
  }
}

document.getElementById("runBtn").addEventListener("click", runFetch);

document.getElementById("saveConfigBtn").addEventListener("click", async () => {
  const cacheUrl = (configUrlEl.value || "").trim();
  const keyPrefix = (configPrefixEl.value || "").trim();
  const sourceSelector = (sourceSelectorEl.value || "").trim();
  const targetSelector = (targetSelectorEl.value || "").trim();

  await writeStorage({
    [STORAGE_CONFIG_URL]: cacheUrl,
    [STORAGE_CONFIG_PREFIX]: keyPrefix,
    [STORAGE_SOURCE_SELECTOR]: sourceSelector,
    [STORAGE_TARGET_SELECTOR]: targetSelector
  });

  setStatus("Config saved.");
});

document.getElementById("addBtn").addEventListener("click", async () => {
  const code = (newCodeEl.value || "").trim();
  if (!code) return;

  const { codes, defaultCode } = await readStorage();
  if (codes.includes(code)) {
    setStatus("Code already exists.");
    return;
  }

  const nextCodes = [...codes, code];
  const nextDefault = defaultCode || code;
  await writeStorage({
    [STORAGE_KEY]: nextCodes,
    [STORAGE_DEFAULT]: nextDefault
  });

  newCodeEl.value = "";
  renderCodes(nextCodes, nextDefault);
  setStatus("Added.");
});

(async () => {
  const {
    codes,
    defaultCode,
    cacheUrl,
    keyPrefix,
    sourceSelector,
    targetSelector
  } = await readStorage();

  configUrlEl.value = cacheUrl;
  configPrefixEl.value = keyPrefix;
  sourceSelectorEl.value = sourceSelector;
  targetSelectorEl.value = targetSelector;
  renderCodes(codes, defaultCode);
})();
