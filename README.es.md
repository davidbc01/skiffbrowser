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
  <a href="README.md">English</a> · Español · <a href="https://skiffbrowser.vercel.app/es/">Web</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/palette-dark-es.png" />
    <img src="docs/screenshots/palette-light-es.png" width="250" alt="Paleta de comandos de Skiff" />
  </picture>
  &nbsp;&nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/stacks-dark-es.png" />
    <img src="docs/screenshots/stacks-light-es.png" width="250" alt="Stacks de Skiff" />
  </picture>
  &nbsp;&nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/spaces-dark-es.png" />
    <img src="docs/screenshots/spaces-light-es.png" width="250" alt="Espacios de Skiff" />
  </picture>
</p>

## ¿Qué es Skiff?

Skiff es un proyecto personal de código abierto para aprender hasta dónde se puede llevar un navegador Chromium pensado para quien construye cosas. Empieza como una extensión que funciona en Chrome, Brave, Edge y cualquier navegador basado en Chromium, y va creciendo paso a paso.

Casi todo lo que hace, un navegador ya lo puede hacer en algún menú. Skiff lo pone detrás de un atajo y un cuadro de búsqueda, lo agrupa en rutinas y lo adapta al stack con el que trabajas.

## Funciones

- **Paleta de comandos.** Pulsa `Ctrl+Shift+K`, escribe y pulsa `Enter`. La búsqueda ignora los acentos, las flechas mueven la selección y `Esc` limpia.
- **Espacios.** Un conjunto guardado de URLs que se abre como un único grupo de pestañas, con el nombre del espacio como título. Una rutina es simplemente un espacio. Cada espacio puede tener notas rápidas, y la paleta puede copiarlas.
- **Plantillas.** Crea un espacio a partir de una rutina ya hecha: revisión diaria, revisión semanal, día de lanzamiento, día de contenido, o un entorno de desarrollo con Astro o con Laravel.
- **Stacks.** Activa los stacks con los que trabajas: Front end, Back end, Astro, Laravel, Node y TypeScript, DevOps, Seguridad y Git. Cada uno añade a la paleta sus enlaces de documentación, sus comandos habituales para copiar y sus propias herramientas. Los comandos de los stacks apagados se siguen encontrando al buscar.
- **Tus propios comandos.** Añade los enlaces que abres a diario y los textos que pegas todo el rato.
- **Constructor de enlaces UTM.** Añade `utm_source`, `utm_medium`, `utm_campaign` y, si quieres, `utm_term` y `utm_content` a cualquier enlace. Empieza con la dirección de tu pestaña actual, enseña el resultado mientras escribes y recuerda tu última fuente, medio y campaña.
- **Visor de JSON.** Una página en su propia pestaña, que se abre desde la paleta. Pega, suelta o abre un archivo JSON y explóralo como un árbol que se pliega y se despliega, con un color distinto para cada tipo de valor. Busca claves y valores, copia la ruta (como `$.users[0].name`) o el valor de cualquier nodo, y formatea o minifica el texto. Si el JSON no es válido, te dice la línea y la columna. Los documentos grandes se dibujan poco a poco, así que la página va fluida.
- **Cliente de APIs.** La segunda pestaña de la misma página, que se abre desde la paleta. Elige el método, escribe la dirección, añade cabeceras y un cuerpo, y pulsa Enviar (o `Ctrl+Enter`). Ves el estado, el tiempo, el tamaño, las cabeceras de la respuesta y el cuerpo, formateado si es JSON, y puedes pasar la respuesta al visor de JSON. Las peticiones salen sin cookies y las respuestas nunca se guardan. Además puedes:
  - Copiar la petición como comando cURL.
  - Exportación e importación de las peticiones guardadas y las variables en un archivo JSON aparte (`skiff-api-<fecha>.json`). El archivo incluye los valores de las variables, así que no lo compartas si tienen tokens. Las peticiones guardadas se listan por nombre.
  - Guardar una petición con un nombre y cargarla más tarde.
  - Usar variables como `{{baseUrl}}` o `{{token}}` en la dirección, en los valores de las cabeceras y en el cuerpo, para cambiar de servidor o de token en un solo sitio.
- **Inspector de peticiones (necesita el ayudante).** La tercera pestaña de la misma página. El ayudante es un programa pequeño escrito en Rust que se ejecuta en tu equipo y con el que Skiff habla mediante native messaging. Inicia un proxy inverso delante de tu servidor local (por ejemplo, el puerto 8080 delante de `localhost:3000`), usa tu aplicación a través del proxy y la pestaña lista cada petición: método, ruta, estado, tiempo, cabeceras y cuerpos, con el JSON indentado. Filtra la lista, copia una petición como cURL, repítela con un clic, copia el cuerpo de una respuesta o ábrelo en el visor de JSON. La pestaña también te dice si el ayudante está instalado y actualizado, y te da el comando para instalarlo. Nada más en Skiff necesita el ayudante.
- **Herramientas rápidas.**
  - Abrir localhost:3000 o localhost:5173, o GitHub.
  - Copiar la URL de la pestaña, su título, o la pestaña como enlace Markdown. Copiar todas las pestañas de la ventana como lista Markdown.
  - Duplicar una pestaña, o cerrar las pestañas duplicadas de la ventana.
  - Borrar los datos del sitio actual y recargar.
  - Guardar una captura de la pestaña visible.
  - Cambiar el tamaño de la ventana a móvil, tablet o portátil, o maximizarla.
  - Formatear o minificar el JSON del portapapeles.
- **Herramientas para desarrollo.** Trabajan con el portapapeles y se ejecutan en tu equipo.
  - Codificar y decodificar Base64 y URL.
  - Decodificar un JWT: cabecera, contenido y las fechas de `exp`, `iat` y `nbf`. La firma no se verifica.
  - Copiar un UUID nuevo.
  - Convertir un timestamp Unix en fecha y al revés, o copiar el timestamp actual.
- **Herramientas de DevOps y seguridad.**
  - Copiar un secreto aleatorio (64 caracteres hex) o una contraseña segura, generados con el generador aleatorio seguro del navegador.
  - Hash SHA-256 del portapapeles.
  - Comprobar el sitio de la pestaña actual en Security Headers, SSL Labs, Observatory, VirusTotal, PageSpeed, DNS Checker o la Wayback Machine.
- **Importar y exportar.** Haz una copia de tus espacios, con sus notas, en un archivo JSON y llévalos de un navegador a otro.
- **Tema claro y oscuro.** Sigue el tema de tu sistema.
- **Inglés y español.** La interfaz usa el idioma de tu navegador.

## Instalación

Skiff todavía no está en la Chrome Web Store, así que se instala a mano. Hay dos formas.

**Opción 1: descargar la release (sin Node.js).** Descarga el archivo ZIP de la [última release](https://github.com/davidbc01/skiffbrowser/releases/latest) y descomprímelo. Necesitas un navegador basado en Chromium (versión 114 o superior).

**Opción 2: compilarlo desde el código.** Necesitas Node.js 20 o superior y un navegador basado en Chromium (versión 114 o superior).

```bash
git clone https://github.com/davidbc01/skiffbrowser.git
cd skiffbrowser
npm ci
npm run build
```

Después, en tu navegador:

1. Abre `chrome://extensions` (o `brave://extensions`, `edge://extensions`).
2. Activa el **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige la carpeta descomprimida (opción 1) o la carpeta `dist` (opción 2).
4. Pulsa el icono de Skiff, o usa `Ctrl+Shift+K`.

Si el atajo no hace nada, puede que otra extensión lo esté usando. Puedes cambiarlo en `chrome://extensions/shortcuts`.

### El ayudante (opcional, Windows)

El ayudante se compila desde la carpeta `helper` del repositorio, así que si has instalado Skiff con el ZIP de la release, para él necesitas además una copia del repositorio (`git clone`) y ejecutar el comando desde su carpeta. Necesitas [Rust](https://rustup.rs). Abre la pestaña Inspector de Skiff (el comando "Abrir inspector de peticiones" de la paleta): te enseña el comando exacto para tu instalación. Compila el ayudante y lo registra en Brave, Chrome y Edge solo para tu extensión. Después de actualizar Skiff, ejecuta el comando otra vez para recompilar el ayudante: la pestaña Inspector te avisa cuando el ayudante es anterior al que Skiff necesita. Más detalles en [helper/README.md](helper/README.md).

## Permisos y privacidad

Skiff pide lo mínimo que necesita y cada permiso está ligado a una función. No hay servidor ni analíticas, y la extensión no hace peticiones de red por sí sola. El cliente de APIs solo envía la petición que escribes, cuando pulsas Enviar, y sin cookies. Tus espacios y sus notas, tus stacks, tus comandos propios, tus últimos valores UTM y las peticiones y variables que decides guardar en el cliente de APIs se guardan en tu navegador, sin cifrar. Las respuestas del cliente de APIs, el JSON que abres en el visor y las peticiones y respuestas del inspector nunca se guardan ni se envían a ningún otro sitio: el inspector las guarda solo en la memoria de su pestaña. El ayudante se ejecuta en tu equipo, y solo la extensión Skiff con el ID para el que lo instalaste puede arrancarlo. Su proxy escucha solo en tu propio equipo (127.0.0.1) y solo reenvía a direcciones de tu propio equipo.

| Permiso | Para qué se necesita |
| --- | --- |
| `sidePanel` | Muestra la paleta en el panel lateral del navegador. |
| `tabs` | Abre, duplica, cierra y lee las pestañas que usan los comandos, los espacios y el constructor de UTM. |
| `tabGroups` | Abre un espacio como un grupo de pestañas con nombre. |
| `storage` | Guarda tus espacios, stacks, comandos propios, peticiones guardadas, variables y últimos valores UTM en tu navegador. |
| `clipboardRead`, `clipboardWrite` | Copiar URLs, enlaces y valores generados, transformar el texto del portapapeles y arrancar el visor de JSON con el JSON que has copiado. |
| `browsingData` | Borra las cookies y el almacenamiento del sitio actual. Solo se ejecuta cuando eliges ese comando. |
| `nativeMessaging` | Habla con el ayudante de Skiff, un programa que instalas tú. No pasa nada hasta que lo instalas y arrancas el proxy desde la pestaña Inspector. |
| Opcional: otros sitios | Solo se pide cuando una función lo necesita: todos los sitios la primera vez que haces una captura, y un servidor cada vez, la primera vez que lo llamas desde el cliente de APIs. |

Las comprobaciones en Security Headers, SSL Labs y los demás servicios abren su página en una pestaña nueva, con la dirección del sitio en el que estás. Solo se ejecutan cuando las eliges. La página que se abre pertenece a ese servicio, así que se aplica su propia política de privacidad.

## Notas

- Los comandos de tamaño de ventana fijan el tamaño exterior de la ventana. El navegador tiene un ancho mínimo y el panel lateral ocupa parte, así que la página puede quedar más estrecha que el tamaño elegido.
- Borrar los datos del sitio afecta solo al origen de la pestaña activa.
- La herramienta de JWT solo decodifica. Nunca comprueba la firma, así que no la uses para decidir si un token es de fiar.
- Los comandos y comprobaciones de seguridad son para sitios y servidores que sean tuyos o que tengas permiso para probar.
- El constructor de UTM sustituye cualquier parámetro `utm_*` que el enlace ya tuviera y convierte los espacios en guiones. Respeta las mayúsculas y las minúsculas, porque las herramientas de analítica las tratan como valores distintos.
- El visor de JSON lee los números como lo hace el navegador, así que los enteros mayores que 2^53 pueden perder precisión en el árbol. El texto de la izquierda no se cambia nunca salvo que pulses Formatear o Minificar.
- El cliente de APIs pide permiso para un servidor cada vez, y el permiso cubre todos los puertos de ese servidor (permitir `localhost` cubre `localhost:3000` y `localhost:5173`). Una petición sin respuesta tras 30 segundos se cancela.
- El cliente de APIs no envía cookies, y el navegador decide él mismo algunas cabeceras (como `Cookie`, `Host` u `Origin`), así que no se pueden fijar. Las respuestas se leen como texto UTF-8, los archivos binarios no se muestran y solo se dibujan los primeros 500 000 caracteres de un cuerpo.
- Las variables se escriben como `{{nombre}}`, con letras, números, `_`, `-` o `.`, empezando por una letra o `_`. Se sustituyen en la dirección, en los valores de las cabeceras y en el cuerpo, al enviar la petición o al copiarla como cURL. Un `{{nombre}}` sin valor detiene la petición, así que un error al escribirlo nunca llega al servidor. Una petición guardada conserva el `{{nombre}}`, no su valor. Guardar con un nombre que ya existe reemplaza esa petición, y puedes guardar hasta 100.
- Las peticiones guardadas y las variables se guardan en tu navegador sin cifrar. No guardes ahí secretos de cuentas reales: usa tokens de prueba.
- Copiar como cURL usa comillas de bash: en PowerShell, escribe `curl.exe` y funciona igual.
- Llama solo a APIs que sean tuyas o que tengas permiso para usar.
- El inspector lee solo http plano (no https) y solo servidores de tu propio equipo. Abre `http://localhost:<puerto del proxy>` en tu navegador en lugar de la dirección de tu servidor. El proxy pide a tu servidor respuestas sin comprimir y cambia la cabecera `Host` por la del servidor. La lista guarda las últimas 500 peticiones y muestra los primeros 100 KB de cada cuerpo; los cuerpos binarios o comprimidos no se muestran. Los WebSockets y la recarga en caliente (como la de Vite) pasan por el proxy, pero sus mensajes no se registran. El proxy funciona mientras la pestaña Inspector está abierta, e iniciarlo vacía la lista.
- "Repetir petición" envía la petición a través del proxy, así que la nueva sale en la lista con su propia respuesta. Necesita que el proxy esté en marcha, y no está disponible para peticiones con un cuerpo binario o cortado, ni para WebSockets. El servidor recibe la petición otra vez, así que piénsalo antes de repetir una que modifique datos.
- Usa el inspector solo con servidores que sean tuyos o que tengas permiso para probar.
- El ayudante solo está probado en Windows por ahora. El instalador es un script de PowerShell y registra el ayudante para el usuario actual, así que no necesita permisos de administrador.

## Desarrollo

```bash
npm run build       # empaqueta src/ y copia extension/ a dist/
npm run typecheck   # tsc --noEmit
npm run icons       # regenera los iconos PNG desde scripts/generate-icons.mjs
```

El código es TypeScript empaquetado con esbuild. Los textos están en `extension/_locales/{en,es}/messages.json`, y los dos archivos deben tener las mismas claves. El CI ejecuta la comprobación de tipos y la compilación en cada push y pull request.

Los stacks son datos simples en `src/catalog.ts`, las herramientas locales están en `src/devtools.ts` y el constructor de UTM en `src/utm.ts`. La página con el visor de JSON, el cliente de APIs y el inspector es `extension/workbench.html`, con su código en `src/workbench.ts` (la página y el visor), `src/apiclient.ts` (el cliente) y `src/inspector.ts` (el inspector). La lógica que no toca la página está en `src/json.ts`, `src/api.ts`, `src/saved.ts` (peticiones guardadas, variables y cURL), `src/helper.ts` (hablar con el ayudante) y `src/inspect.ts` (el registro de peticiones). Añadir un enlace o un comando a un stack es cambiar una línea.

El ayudante es un proyecto de Rust aparte en `helper/`, con sus propias comprobaciones:

```bash
cd helper
cargo test
cargo clippy --all-targets -- -D warnings
cargo fmt --check
```

## Hoja de ruta

- [x] Panel lateral y paleta de comandos
- [x] Espacios, con importar y exportar
- [x] Icono, paleta de color de marca y temas claro y oscuro
- [x] Inglés y español
- [x] Herramientas rápidas y plantillas de espacios
- [x] Perfiles de stack y comandos propios
- [x] Herramientas para desarrollo, DevOps y seguridad
- [x] Constructor de enlaces UTM y notas rápidas por espacio
- [x] Visor de JSON en su propia página
- [x] Cliente de APIs en la misma página
- [x] Ayudante en Rust, conectado mediante native messaging
- [x] Inspector de peticiones: proxy inverso para tu servidor de desarrollo, en el ayudante
- [ ] Versión parcheada de Chromium (opcional, al final del todo)

## Contribuir

Las issues y las pull requests son bienvenidas. Lee antes [CONTRIBUTING.md](CONTRIBUTING.md); es corto.

## Licencia

[MIT](LICENSE)
