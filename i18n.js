const DICT = {
  en: {
    "aip.eyebrow": "ai pack",
    "aip.title": "pack a project for the AI",
    "aip.subtitle": "One text file, no backend. Everything happens in your browser.",
    "aip.tabPack": "pack",
    "aip.tabUnpack": "unpack",
    "aip.pickFolder": "Select folder",
    "aip.dropHint": "or drop files here",
    "aip.pickFiles": "select files",
    "aip.generate": "generate .aip",
    "aip.pasteLabel": "paste .aip content",
    "aip.loadFile": "load file",
    "aip.downloadZip": "download zip",
    "aip.promptEyebrow": "prompt",
    "aip.promptTitle": "AI prompt",
    "aip.promptDesc": "Copy this with the .aip file so the model knows the format and how to answer.",
    "aip.copyPrompt": "copy prompt",
    "aip.copied": "copied to clipboard",
    "aip.ready": "{n} files ready",
    "aip.readyOne": "1 file ready",
    "aip.readySkipped": "{n} files ready · {s} skipped",
    "aip.readySkippedOne": "1 file ready · {s} skipped",
    "aip.packed": "{name} · {size}",
    "aip.loaded": "{name} loaded",
    "aip.unpacked": "{n} files · {size}",
    "aip.unpackedOne": "1 file · {size}",
    "aip.noContent": "no .aip content",
    "aip.noBlocks": "no [FILE:...] blocks found",
    "aip.skippedSize": "skipped · {size} > 2 MB",
    "aip.skippedTotal": "skipped · total limit {size}",
    "aip.skippedBinary": "skipped · binary",
    "aip.skippedFile": "skipped · unreadable",
    "aip.skippedBlocks": "{s} skipped",
    "aip.readError": "could not read the file",
    "aip.tooMany": "too many files (max {max})",
    "aip.tooLarge": "content exceeds {size}",
    "aip.unpackError": "could not build the zip",
    "aip.copyFailed": "copy failed",
    "aip.prompt": `You are editing a project provided in AIP format.

Format rules:
- Each file begins with a line: [FILE:relative/path]
- The content runs until the next [FILE:...] line, minus one separator newline.
- A content line that starts with [FILE: is escaped as \\[FILE: ; keep the escaping.
- Paths are relative to the project root.
- Binary files are omitted.

Task:
<describe the change you want>

Response rules:
- Return only complete [FILE:path] blocks for the files you create or modify.
- Include the full content of each changed file, never a diff or an excerpt.
- Do not wrap the blocks in markdown code fences.
- Preserve the exact relative paths.`
  },
  es: {
    "aip.eyebrow": "ai pack",
    "aip.title": "empaqueta un proyecto para la IA",
    "aip.subtitle": "Un archivo de texto, sin backend. Todo ocurre en el navegador.",
    "aip.tabPack": "empaquetar",
    "aip.tabUnpack": "desempaquetar",
    "aip.pickFolder": "Seleccionar carpeta",
    "aip.dropHint": "o arrastra archivos aquí",
    "aip.pickFiles": "seleccionar archivos",
    "aip.generate": "generar .aip",
    "aip.pasteLabel": "pegar contenido .aip",
    "aip.loadFile": "cargar archivo",
    "aip.downloadZip": "descargar zip",
    "aip.promptEyebrow": "prompt",
    "aip.promptTitle": "Prompt para la IA",
    "aip.promptDesc": "Cópialo junto al archivo .aip para que el modelo sepa el formato y cómo responder.",
    "aip.copyPrompt": "copiar prompt",
    "aip.copied": "copiado al portapapeles",
    "aip.ready": "{n} archivos listos",
    "aip.readyOne": "1 archivo listo",
    "aip.readySkipped": "{n} archivos listos · {s} omitidos",
    "aip.readySkippedOne": "1 archivo listo · {s} omitidos",
    "aip.packed": "{name} · {size}",
    "aip.loaded": "{name} cargado",
    "aip.unpacked": "{n} archivos · {size}",
    "aip.unpackedOne": "1 archivo · {size}",
    "aip.noContent": "no hay contenido .aip",
    "aip.noBlocks": "no se encontraron bloques [FILE:...]",
    "aip.skippedSize": "omitido · {size} > 2 MB",
    "aip.skippedTotal": "omitido · límite total {size}",
    "aip.skippedBinary": "omitido · binario",
    "aip.skippedFile": "omitido · ilegible",
    "aip.skippedBlocks": "{s} omitidos",
    "aip.readError": "no se pudo leer el archivo",
    "aip.tooMany": "demasiados archivos (máx. {max})",
    "aip.tooLarge": "el contenido supera {size}",
    "aip.unpackError": "no se pudo crear el zip",
    "aip.copyFailed": "no se pudo copiar",
    "aip.prompt": `Vas a editar un proyecto entregado en formato AIP.

Reglas del formato:
- Cada archivo empieza con una línea: [FILE:ruta/relativa]
- El contenido llega hasta el siguiente [FILE:...], menos un salto de línea separador.
- Una línea de contenido que empieza por [FILE: se escapa como \\[FILE: ; conserva el escape.
- Las rutas son relativas a la raíz del proyecto.
- Los archivos binarios se omiten.

Tarea:
<describe el cambio que quieres>

Reglas de respuesta:
- Devuelve solo bloques [FILE:ruta] completos de los archivos que crees o modifiques.
- Incluye el contenido completo de cada archivo, nunca un diff ni un fragmento.
- No envuelvas los bloques en vallas de código markdown.
- Conserva las rutas relativas exactas.`
  }
};

export function detectLang() {
  const saved = localStorage.getItem("lang");
  if (saved === "en" || saved === "es") return saved;
  return (navigator.language || "en").toLowerCase().startsWith("es") ? "es" : "en";
}

export function t(lang, key, vars = {}) {
  let value = DICT[lang]?.[key] ?? DICT.en[key] ?? key;
  for (const [name, replacement] of Object.entries(vars)) {
    value = value.replaceAll(`{${name}}`, String(replacement));
  }
  return value;
}

export function applyTranslations(lang) {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-i18n]")) {
    el.textContent = t(lang, el.dataset.i18n);
  }
  for (const el of document.querySelectorAll("[data-i18n-placeholder]")) {
    el.placeholder = t(lang, el.dataset.i18nPlaceholder);
  }
  for (const el of document.querySelectorAll("[data-i18n-title]")) {
    el.title = t(lang, el.dataset.i18nTitle);
  }
}

export function setLang(lang) {
  localStorage.setItem("lang", lang);
}
