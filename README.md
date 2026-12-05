# AIP

Packs a project into one text file and turns a model's answer back into a ZIP. Runs in the browser; no server, no database.

## How to use

### Pack a project

1. Open the site.
2. Choose a folder, select files, or drop them on the box.
3. Check the list: binary and oversized files are skipped.
4. Press `generate .aip`. The browser downloads `project-YYYY-MM-DD.aip`.

### Unpack an answer

1. Open the `unpack` tab.
2. Paste the model answer or load the `.aip` file.
3. Press `download zip`. The browser builds `restored-YYYY-MM-DD.zip`.

### Prompt

Press `copy prompt` and send it with the `.aip`. Paste the model's reply in `unpack`; it must use `[FILE:path]` blocks.

## Format

Each file starts with `[FILE:relative/path]`. Content follows verbatim until the next marker. Text is UTF-8 with LF line endings; CRLF is normalized. A content line starting with `[FILE:` is escaped with a leading backslash. Binary files, `.git`, `node_modules`, `.venv`, `dist` and `build` are skipped. The generated `.aip` includes a short format header and a copyable prompt.

Limits: 400 files, 2 MB per file, 50 MB total.

## Run

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. JSZip is vendored under `vendor/`; no network calls.
The site installs as a PWA and works offline after the first visit.

## Deploy on Netlify

1. Push this repository to GitHub.
2. In Netlify, choose `Add new site` → `Import an existing project` → GitHub.
3. Select the repository. `netlify.toml` sets the publish directory to the repository root.
4. Leave the build command empty and deploy.

The site is static, so Netlify only serves files. GitHub Pages also works, but it cannot send the security headers from `netlify.toml`.

## Languages

English by default; Spanish when the browser language starts with `es`. The `EN`/`ES` button stores the choice in `localStorage`.

## License

AGPL-3.0

---

## Español

Empaqueta un proyecto en un archivo de texto y convierte la respuesta de un modelo en un ZIP. Todo ocurre en el navegador; sin servidor ni base de datos.

### Cómo se usa

#### Empaquetar un proyecto

1. Abre la web.
2. Elige una carpeta, selecciona archivos o arrástralos al recuadro.
3. Revisa la lista: los binarios y los archivos demasiado grandes se omiten.
4. Pulsa `generar .aip`. El navegador descarga `project-AAAA-MM-DD.aip`.

#### Desempaquetar una respuesta

1. Abre la pestaña `desempaquetar`.
2. Pega la respuesta del modelo o carga el archivo `.aip`.
3. Pulsa `descargar zip`. El navegador crea `restored-AAAA-MM-DD.zip`.

#### Prompt

Pulsa `copiar prompt` y envíalo junto al `.aip`. Pega la respuesta del modelo en `desempaquetar`; debe usar bloques `[FILE:ruta]`.

### Formato

Cada archivo empieza por `[FILE:ruta/relativa]`; el contenido sigue literalmente hasta el siguiente marcador. Texto UTF-8 con saltos LF; los CRLF se normalizan. Una línea de contenido que empieza por `[FILE:` se escapa con una barra invertida. Se omiten binarios, `.git`, `node_modules`, `.venv`, `dist` y `build`. El `.aip` generado incluye una cabecera de formato y un prompt copiable.

Límites: 400 archivos, 2 MB por archivo y 50 MB en total.

Para probar:

```sh
python3 -m http.server 8000
```

Abre `http://localhost:8000`. JSZip está en `vendor/`; no hay peticiones externas.

### Desplegar en Netlify

1. Sube este repositorio a GitHub.
2. En Netlify, elige `Add new site` → `Import an existing project` → GitHub.
3. Selecciona el repositorio. `netlify.toml` fija la carpeta publicada en la raíz del repositorio.
4. Deja el comando de build vacío y despliega.

La web es estática, así que Netlify solo sirve archivos. GitHub Pages también funciona, pero no puede enviar las cabeceras de seguridad de `netlify.toml`.

### Idiomas

Inglés por defecto; español si el navegador empieza por `es`. El botón `EN`/`ES` guarda la elección.

### Licencia

AGPL-3.0.
