<p align="center">
  <img src="docs/logo.svg" width="96" height="96" alt="Logo de Skiff" />
</p>

<h1 align="center">Skiff Browser</h1>

<p align="center">
  Una paleta de comandos y una caja de herramientas para desarrolladores y emprendedores, en el panel lateral de tu navegador.
</p>

<p align="center">
  <a href="https://github.com/davidbc01/skiffbrowser/actions/workflows/ci.yml"><img src="https://github.com/davidbc01/skiffbrowser/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/licencia-MIT-blue" alt="Licencia MIT" />
  <img src="https://img.shields.io/badge/manifest-v3-2457c9" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/chromium-114%2B-2457c9" alt="Chromium 114+" />
</p>

<p align="center">
  <a href="README.md">English</a> · Español
</p>

<p align="center">
  <img src="docs/screenshots/palette.png" width="300" alt="Paleta de comandos de Skiff" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/spaces.png" width="300" alt="Espacios de Skiff" />
</p>

## ¿Qué es Skiff?

Skiff es un proyecto personal de código abierto para aprender hasta dónde se puede llevar un navegador Chromium pensado para quien construye cosas. Empieza como una extensión que funciona en Chrome, Brave, Edge y cualquier navegador basado en Chromium, y va creciendo paso a paso.

Casi todo lo que hace, un navegador ya lo puede hacer en algún menú. Skiff lo pone detrás de un atajo y un cuadro de búsqueda, y te deja agruparlo en rutinas.

## Funciones

- **Paleta de comandos.** Pulsa `Ctrl+Shift+K`, escribe y pulsa `Enter`. La búsqueda ignora los acentos, las flechas mueven la selección y `Esc` limpia.
- **Espacios.** Un conjunto guardado de URLs que se abre como un único grupo de pestañas, con el nombre del espacio como título. Una rutina es simplemente un espacio.
- **Plantillas.** Crea un espacio a partir de una rutina ya hecha: revisión diaria, revisión semanal, día de lanzamiento o día de contenido.
- **Herramientas rápidas.**
  - Abrir localhost:3000 o localhost:5173, o GitHub.
  - Copiar la URL de la pestaña, o copiarla como enlace Markdown.
  - Duplicar la pestaña.
  - Borrar los datos del sitio actual y recargar.
  - Guardar una captura de la pestaña visible.
  - Cambiar el tamaño de la ventana a móvil, tablet o portátil, o maximizarla.
  - Formatear o minificar el JSON del portapapeles.
- **Importar y exportar.** Haz una copia de tus espacios en un archivo JSON y llévalos de un navegador a otro.
- **Tema claro y oscuro.** Sigue el tema de tu sistema.
- **Inglés y español.** La interfaz usa el idioma de tu navegador.

## Instalación

Skiff todavía no está en la Chrome Web Store, así que se carga desde el código.

Requisitos: Node.js 20 o superior y un navegador basado en Chromium (versión 114 o superior).

```bash
git clone https://github.com/davidbc01/skiffbrowser.git
cd skiffbrowser
npm ci
npm run build
```

Después, en tu navegador:

1. Abre `chrome://extensions` (o `brave://extensions`, `edge://extensions`).
2. Activa el **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige la carpeta `dist`.
4. Pulsa el icono de Skiff, o usa `Ctrl+Shift+K`.

Si el atajo no hace nada, puede que otra extensión lo esté usando. Puedes cambiarlo en `chrome://extensions/shortcuts`.

## Permisos

Skiff pide lo mínimo que necesita y cada permiso está ligado a una función. Nada sale de tu navegador: no hay servidor, ni analíticas, ni peticiones de red hechas por la extensión.

| Permiso | Para qué se necesita |
| --- | --- |
| `sidePanel` | Muestra la paleta en el panel lateral del navegador. |
| `tabs` | Abre, duplica y lee las pestañas que usan los comandos y los espacios. |
| `tabGroups` | Abre un espacio como un grupo de pestañas con nombre. |
| `storage` | Guarda tus espacios en tu navegador. |
| `clipboardRead`, `clipboardWrite` | Copiar URLs y enlaces Markdown, y formatear o minificar JSON desde el portapapeles. |
| `browsingData` | Borra las cookies y el almacenamiento del sitio actual. Solo se ejecuta cuando eliges ese comando. |
| Opcional: todos los sitios | Solo se pide la primera vez que haces una captura, porque capturar una pestaña lo necesita. |

## Notas

- Los comandos de tamaño de ventana fijan el tamaño exterior de la ventana. El navegador tiene un ancho mínimo y el panel lateral ocupa parte, así que la página puede quedar más estrecha que el tamaño elegido.
- Borrar los datos del sitio afecta solo al origen de la pestaña activa.

## Desarrollo

```bash
npm run build       # empaqueta src/ y copia extension/ a dist/
npm run typecheck   # tsc --noEmit
npm run icons       # regenera los iconos PNG desde scripts/generate-icons.mjs
```

El código es TypeScript empaquetado con esbuild. Los textos están en `extension/_locales/{en,es}/messages.json`, y los dos archivos deben tener las mismas claves. El CI ejecuta la comprobación de tipos y la compilación en cada push y pull request.

## Hoja de ruta

- [x] Panel lateral y paleta de comandos
- [x] Espacios, con importar y exportar
- [x] Icono, paleta de color de marca y temas claro y oscuro
- [x] Inglés y español
- [x] Herramientas rápidas y plantillas de espacios
- [ ] Perfiles de stack: conjuntos de comandos y espacios ya preparados para front, back, Astro, Laravel y más
- [ ] Más herramientas para desarrollo, DevOps y seguridad
- [ ] Constructor de enlaces UTM y notas rápidas por espacio
- [ ] Página con visor de JSON y cliente de APIs
- [ ] Ayudante en Rust (native messaging) con un inspector local de peticiones
- [ ] Versión parcheada de Chromium (opcional, al final del todo)

## Contribuir

Las issues y las pull requests son bienvenidas. Lee antes [CONTRIBUTING.md](CONTRIBUTING.md); es corto.

## Licencia

[MIT](LICENSE)