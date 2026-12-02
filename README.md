# AIP

Packs a project into one text file and turns a model's answer back into a ZIP. Runs in the browser; no server, no database.

## Format

Each file starts with `[FILE:relative/path]`. Content follows verbatim until the next marker. Text is UTF-8 with LF line endings; CRLF is normalized. Binary files, `.git`, `node_modules`, `.venv`, `dist` and `build` are skipped. The generated `.aip` includes a short format header and a copyable prompt.

Limits: 400 files, 2 MB per file, 50 MB total.

## Run

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. JSZip is vendored under `vendor/`; no network calls.

## Deploy

Publish the folder on GitHub Pages or Netlify. `netlify.toml` adds security headers; GitHub Pages cannot set headers. No build step.

## Languages

English by default; Spanish when the browser language starts with `es`. The `EN`/`ES` button stores the choice in `localStorage`.

## License

AGPL-3.0

---

## Español

Empaqueta un proyecto en un archivo de texto y convierte la respuesta de un modelo en un ZIP. Todo ocurre en el navegador; sin servidor ni base de datos.

Cada archivo empieza por `[FILE:ruta/relativa]`; el contenido sigue literalmente hasta el siguiente marcador. Texto UTF-8 con saltos LF; los CRLF se normalizan. Se omiten binarios, `.git`, `node_modules`, `.venv`, `dist` y `build`. El `.aip` generado incluye una cabecera de formato y un prompt copiable.

Límites: 400 archivos, 2 MB por archivo y 50 MB en total.

Para probar:

```sh
python3 -m http.server 8000
```

Abre `http://localhost:8000`. JSZip está en `vendor/`; no hay peticiones externas.

Para publicar, sube la carpeta a GitHub Pages o Netlify. `netlify.toml` añade cabeceras de seguridad; GitHub Pages no permite cabeceras. No hay build.

Idiomas: inglés por defecto; español si el navegador empieza por `es`. El botón `EN`/`ES` guarda la elección.

Licencia: AGPL-3.0.
