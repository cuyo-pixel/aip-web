import { detectLang, applyTranslations, setLang, t } from "./i18n.js";

const JSZip = window.JSZip;

const MAX_FILES = 400;
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_TOTAL_BYTES = 50 * 1024 * 1024;
const BINARY_EXTENSIONS = new Set([
  "png", "jpg", "jpeg", "gif", "webp", "avif", "ico", "pdf",
  "zip", "gz", "7z", "rar", "woff", "woff2", "ttf", "otf",
  "mp3", "mp4", "webm", "mov", "wav", "ogg", "wasm",
  "exe", "dll", "so", "dylib", "bin",
]);
const SKIP_DIRS = [".git", "node_modules", ".venv", "venv", "__pycache__", "dist", "build", ".next"];
const HEADER = [
  "# AIP 1.0 | {date}",
  "# FORMAT: each file starts with [FILE:relative/path]; content follows until the next [FILE:] line. A content line starting with [FILE: is escaped as \\[FILE:.",
  "# OUTPUT: return complete [FILE:path] blocks for changed files, no markdown fences, no diffs.",
].join("\n");

const packPanel = document.querySelector("#packPanel");
const unpackPanel = document.querySelector("#unpackPanel");
const tabs = [...document.querySelectorAll(".tab")];
const dropzone = document.querySelector(".dropzone");
const folderInput = document.querySelector("#folderInput");
const fileInput = document.querySelector("#fileInput");
const pickFiles = document.querySelector("#pickFiles");
const packBtn = document.querySelector("#packBtn");
const packMsg = document.querySelector("#packMsg");
const fileList = document.querySelector("#fileList");
const aipText = document.querySelector("#aipText");
const aipFile = document.querySelector("#aipFile");
const pickAip = document.querySelector("#pickAip");
const unpackBtn = document.querySelector("#unpackBtn");
const unpackMsg = document.querySelector("#unpackMsg");
const promptText = document.querySelector("#promptText");
const copyPrompt = document.querySelector("#copyPrompt");
const promptMsg = document.querySelector("#promptMsg");
const themeToggle = document.querySelector("#themeToggle");
const langToggle = document.querySelector("#langToggle");

let currentFiles = [];
let pendingContent = null;
let lang = detectLang();

function setStatus(el, message, error = false) {
  el.textContent = message || "";
  el.classList.toggle("error", Boolean(error));
}

function syncPrompt() {
  promptText.value = t(lang, "aip.prompt");
}

function syncLanguage() {
  applyTranslations(lang);
  langToggle.textContent = lang.toUpperCase();
  syncPrompt();
}

langToggle.addEventListener("click", () => {
  lang = lang === "en" ? "es" : "en";
  setLang(lang);
  syncLanguage();
});

function switchTab(name) {
  for (const tab of tabs) {
    const active = tab.dataset.tab === name;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
  }
  packPanel.hidden = name !== "pack";
  unpackPanel.hidden = name !== "unpack";
}

for (const tab of tabs) {
  tab.addEventListener("click", () => switchTab(tab.dataset.tab));
}

tabs.forEach((tab, index) => {
  tab.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = tabs[(index + step + tabs.length) % tabs.length];
    next.focus();
    switchTab(next.dataset.tab);
  });
});

function isSkipped(path) {
  const parts = path.split("/");
  return parts.some((part) => SKIP_DIRS.includes(part));
}

function looksBinary(bytes) {
  const limit = Math.min(bytes.length, 1024);
  for (let i = 0; i < limit; i += 1) {
    if (bytes[i] === 0) return true;
  }
  return false;
}

function humanSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function cleanPath(raw) {
  const parts = raw.trim().replaceAll("\\", "/").split("/");
  const out = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") {
      out.pop();
      continue;
    }
    if (/^[a-zA-Z]:$/.test(part)) continue;
    out.push(part.replace(/[\u0000-\u001f<>:"|?*]/g, "_"));
  }
  return out.join("/");
}

function escapeMarkers(text) {
  return text.replace(/^\[FILE:/gm, "\\[FILE:");
}

function unescapeMarkers(text) {
  return text.replace(/^\\\[FILE:/gm, "[FILE:");
}

function appendFileRow(parent, path, detail, binary) {
  const row = document.createElement("div");
  if (binary) row.className = "bin";
  row.textContent = `${path} · ${detail}`;
  parent.appendChild(row);
}

async function acceptFiles(incoming) {
  const files = [];
  const rows = document.createDocumentFragment();
  let skipped = 0;
  let totalBytes = 0;

  const skip = (path, detail) => {
    skipped += 1;
    appendFileRow(rows, path, detail, true);
  };

  for (const file of incoming) {
    const path = file.webkitRelativePath || file.name;
    const ext = path.split(".").pop()?.toLowerCase() ?? "";

    if (isSkipped(path) || files.length >= MAX_FILES) {
      skipped += 1;
      continue;
    }

    if (file.size > MAX_BYTES) {
      skip(path, t(lang, "aip.skippedSize", { size: humanSize(file.size) }));
      continue;
    }

    if (totalBytes + file.size > MAX_TOTAL_BYTES) {
      skip(path, t(lang, "aip.skippedTotal", { size: humanSize(MAX_TOTAL_BYTES) }));
      continue;
    }

    if (BINARY_EXTENSIONS.has(ext)) {
      skip(path, t(lang, "aip.skippedBinary"));
      continue;
    }

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (looksBinary(bytes)) {
        skip(path, t(lang, "aip.skippedBinary"));
        continue;
      }

      let text;
      try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      } catch {
        skip(path, t(lang, "aip.skippedBinary"));
        continue;
      }

      files.push({ path, text: text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n") });
      totalBytes += file.size;
      appendFileRow(rows, path, humanSize(file.size), false);
    } catch {
      skip(path, t(lang, "aip.skippedFile"));
    }
  }

  currentFiles = files;
  fileList.replaceChildren(rows);

  let message;
  if (files.length === 1) {
    message = skipped
      ? t(lang, "aip.readySkippedOne", { s: skipped })
      : t(lang, "aip.readyOne");
  } else {
    message = skipped
      ? t(lang, "aip.readySkipped", { n: files.length, s: skipped })
      : t(lang, "aip.ready", { n: files.length });
  }
  setStatus(packMsg, message);
  packBtn.disabled = files.length === 0;
}

async function handleFiles(input) {
  const files = [...input.files];
  input.value = "";
  if (!files.length) return;

  packBtn.disabled = true;
  try {
    await acceptFiles(files);
  } catch (error) {
    console.error(error);
    setStatus(packMsg, t(lang, "aip.readError"), true);
  } finally {
    packBtn.disabled = currentFiles.length === 0;
  }
}

folderInput.addEventListener("change", () => handleFiles(folderInput));
fileInput.addEventListener("change", () => handleFiles(fileInput));
pickFiles.addEventListener("click", () => fileInput.click());

for (const type of ["dragenter", "dragover"]) {
  dropzone.addEventListener(type, (event) => {
    event.preventDefault();
    dropzone.classList.add("over");
  });
}

for (const type of ["dragleave", "drop"]) {
  dropzone.addEventListener(type, (event) => {
    event.preventDefault();
    dropzone.classList.remove("over");
  });
}

dropzone.addEventListener("drop", (event) => {
  if (event.dataTransfer?.files?.length) acceptFiles(event.dataTransfer.files);
});

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

packBtn.addEventListener("click", async () => {
  if (!currentFiles.length) return;

  packBtn.disabled = true;
  try {
    const stamp = new Date().toISOString();
    const blocks = currentFiles.map((file) => `[FILE:${file.path}]\n${escapeMarkers(file.text)}`);
    const content = `${HEADER.replace("{date}", stamp)}\n\n${blocks.join("\n")}\n`;
    const name = `project-${stamp.slice(0, 10)}.aip`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    download(blob, name);
    setStatus(packMsg, t(lang, "aip.packed", { name, size: humanSize(blob.size) }));
  } finally {
    packBtn.disabled = false;
  }
});

pickAip.addEventListener("click", () => aipFile.click());

aipText.addEventListener("input", () => {
  pendingContent = null;
});

aipFile.addEventListener("change", async () => {
  const file = aipFile.files?.[0];
  aipFile.value = "";
  if (!file) return;

  try {
    pendingContent = await file.text();
    aipText.value = pendingContent;
    setStatus(unpackMsg, t(lang, "aip.loaded", { name: file.name }));
  } catch (error) {
    pendingContent = null;
    console.error(error);
    setStatus(unpackMsg, t(lang, "aip.readError"), true);
  }
});

function parseAip(raw) {
  const content = raw.replace(/\r\n?/g, "\n");
  const marker = /^\[FILE:([^\]\n]+)\][ \t]*$/gm;
  const matches = [...content.matchAll(marker)];

  if (!matches.length) return { files: [], skipped: 0 };
  if (matches.length > MAX_FILES) {
    return { error: "aip.tooMany", vars: { max: MAX_FILES } };
  }

  const files = [];
  const seen = new Set();
  let skipped = 0;
  let totalBytes = 0;

  for (let i = 0; i < matches.length; i += 1) {
    const start = matches[i].index + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : content.length;
    let body = content.slice(start, end);

    if (body.startsWith("\n")) body = body.slice(1);
    if (body.endsWith("\n")) body = body.slice(0, -1);

    body = unescapeMarkers(body);
    const path = cleanPath(matches[i][1]);
    if (!path || seen.has(path)) {
      skipped += 1;
      continue;
    }

    totalBytes += new TextEncoder().encode(body).length;
    if (totalBytes > MAX_TOTAL_BYTES) {
      return { error: "aip.tooLarge", vars: { size: humanSize(MAX_TOTAL_BYTES) } };
    }

    seen.add(path);
    files.push({ path, body });
  }

  return { files, skipped };
}

unpackBtn.addEventListener("click", async () => {
  const content = pendingContent ?? aipText.value;
  if (!content.trim()) {
    setStatus(unpackMsg, t(lang, "aip.noContent"), true);
    return;
  }

  const parsed = parseAip(content);
  if (parsed.error) {
    setStatus(unpackMsg, t(lang, parsed.error, parsed.vars), true);
    return;
  }

  if (!parsed.files.length) {
    setStatus(unpackMsg, t(lang, "aip.noBlocks"), true);
    return;
  }

  unpackBtn.disabled = true;
  try {
    const zip = new JSZip();
    for (const file of parsed.files) zip.file(file.path, file.body);

    const blob = await zip.generateAsync({ type: "blob" });
    download(blob, `restored-${new Date().toISOString().slice(0, 10)}.zip`);

    let message = parsed.files.length === 1
      ? t(lang, "aip.unpackedOne", { size: humanSize(blob.size) })
      : t(lang, "aip.unpacked", { n: parsed.files.length, size: humanSize(blob.size) });
    if (parsed.skipped) {
      message += ` · ${t(lang, "aip.skippedBlocks", { s: parsed.skipped })}`;
    }
    setStatus(unpackMsg, message);
  } catch (error) {
    console.error(error);
    setStatus(unpackMsg, t(lang, "aip.unpackError"), true);
  } finally {
    unpackBtn.disabled = false;
  }
});

copyPrompt.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(promptText.value);
    setStatus(promptMsg, t(lang, "aip.copied"));
  } catch {
    promptText.select();
    const copied = document.execCommand("copy");
    setStatus(
      promptMsg,
      copied ? t(lang, "aip.copied") : t(lang, "aip.copyFailed"),
      !copied
    );
  }
});

function applyTheme(theme) {
  const next = theme === "paper" ? "paper" : "amoled";
  document.documentElement.dataset.theme = next;
  themeToggle.textContent = next;
  localStorage.setItem("aip-theme", next);
}

themeToggle.addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme === "amoled" ? "paper" : "amoled");
});

syncLanguage();
applyTheme(localStorage.getItem("aip-theme") || "amoled");

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
