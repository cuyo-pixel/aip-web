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

const packPanel = document.querySelector("#packPanel");
const unpackPanel = document.querySelector("#unpackPanel");
const tabs = [...document.querySelectorAll(".tab")];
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
  for (const tab of tabs) tab.classList.toggle("active", tab.dataset.tab === name);
  packPanel.hidden = name !== "pack";
  unpackPanel.hidden = name !== "unpack";
}

for (const tab of tabs) {
  tab.addEventListener("click", () => switchTab(tab.dataset.tab));
}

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

async function acceptFiles(fileListLike) {
  const incoming = [...fileListLike];
  currentFiles = [];
  fileList.replaceChildren();

  let skipped = 0;
  let totalBytes = 0;
  for (const file of incoming) {
    const path = file.webkitRelativePath || file.name;
    const ext = path.split(".").pop()?.toLowerCase() ?? "";

    if (isSkipped(path) || currentFiles.length >= MAX_FILES) {
      skipped += 1;
      continue;
    }

    if (file.size > MAX_BYTES) {
      skipped += 1;
      appendFileRow(path, t(lang, "aip.skippedSize", { size: humanSize(file.size) }), true);
      continue;
    }

    if (totalBytes + file.size > MAX_TOTAL_BYTES) {
      skipped += 1;
      appendFileRow(path, t(lang, "aip.skippedTotal", { size: humanSize(MAX_TOTAL_BYTES) }), true);
      continue;
    }

    if (BINARY_EXTENSIONS.has(ext)) {
      skipped += 1;
      appendFileRow(path, t(lang, "aip.skippedBinary"), true);
      continue;
    }

    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (looksBinary(bytes)) {
      skipped += 1;
      appendFileRow(path, t(lang, "aip.skippedBinary"), true);
      continue;
    }

    let text;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      skipped += 1;
      appendFileRow(path, t(lang, "aip.skippedBinary"), true);
      continue;
    }

    currentFiles.push({ path, text, size: file.size });
    totalBytes += file.size;
    appendFileRow(path, humanSize(file.size), false);
  }

  packBtn.disabled = currentFiles.length === 0;
  let message;
  if (currentFiles.length === 1) {
    message = skipped
      ? t(lang, "aip.readySkippedOne", { s: skipped })
      : t(lang, "aip.readyOne");
  } else {
    message = skipped
      ? t(lang, "aip.readySkipped", { n: currentFiles.length, s: skipped })
      : t(lang, "aip.ready", { n: currentFiles.length });
  }
  setStatus(packMsg, message);
}

function appendFileRow(path, detail, binary) {
  const row = document.createElement("div");
  row.className = binary ? "bin" : "";
  row.textContent = `${path} · ${detail}`;
  fileList.appendChild(row);
}

folderInput.addEventListener("change", () => acceptFiles(folderInput.files));
fileInput.addEventListener("change", () => acceptFiles(fileInput.files));
pickFiles.addEventListener("click", () => fileInput.click());

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

packBtn.addEventListener("click", () => {
  if (!currentFiles.length) return;

  const stamp = new Date().toISOString();
  const chunks = [
    `# AIP 1.0 | ${stamp}\n`,
    "# FORMAT: each file starts with [FILE:relative/path]; content follows verbatim until the next [FILE:] line.\n",
    "# OUTPUT: return complete [FILE:path] blocks for changed files, no markdown fences, no diffs.\n",
  ];
  for (const file of currentFiles) {
    chunks.push(`\n[FILE:${file.path}]\n${file.text.replace(/\n?$/, "\n")}`);
  }

  const content = chunks.join("");
  const name = `project-${stamp.slice(0, 10)}.aip`;
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  download(blob, name);
  setStatus(packMsg, t(lang, "aip.packed", { name, size: humanSize(blob.size) }));
});

pickAip.addEventListener("click", () => aipFile.click());

aipFile.addEventListener("change", async () => {
  const file = aipFile.files?.[0];
  if (!file) return;
  aipText.value = await file.text();
  setStatus(unpackMsg, t(lang, "aip.loaded", { name: file.name }));
});

function parseAip(content) {
  const marker = /^\[FILE:(.+?)\]\s*$/gm;
  const matches = [...content.matchAll(marker)];
  const files = [];

  for (let i = 0; i < matches.length; i += 1) {
    const start = matches[i].index + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : content.length;
    let body = content.slice(start, end);
    body = body.replace(/^\r?\n/, "").replace(/\r?\n$/, "\n");
    files.push({ path: matches[i][1].trim(), body });
  }

  return files;
}

unpackBtn.addEventListener("click", async () => {
  const content = aipText.value.trim();
  if (!content) {
    setStatus(unpackMsg, t(lang, "aip.noContent"), true);
    return;
  }

  const files = parseAip(content);
  if (!files.length) {
    setStatus(unpackMsg, t(lang, "aip.noBlocks"), true);
    return;
  }

  const zip = new JSZip();
  for (const file of files) {
    const safePath = file.path.replace(/^\/+/, "").replaceAll("..", "_");
    zip.file(safePath, file.body);
  }

  const blob = await zip.generateAsync({ type: "blob" });
  download(blob, `restored-${new Date().toISOString().slice(0, 10)}.zip`);
  setStatus(
    unpackMsg,
    files.length === 1
      ? t(lang, "aip.unpackedOne", { size: humanSize(blob.size) })
      : t(lang, "aip.unpacked", { n: files.length, size: humanSize(blob.size) })
  );
});

copyPrompt.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(promptText.value);
    setStatus(promptMsg, t(lang, "aip.copied"));
  } catch {
    promptText.select();
    document.execCommand("copy");
    setStatus(promptMsg, t(lang, "aip.copied"));
  }
});

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === "amoled" ? "amoled" : "paper";
  localStorage.setItem("aip-theme", theme);
}

themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "amoled" ? "paper" : "amoled";
  applyTheme(next);
});

syncLanguage();
applyTheme(localStorage.getItem("aip-theme") || "amoled");
