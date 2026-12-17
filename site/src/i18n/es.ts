import type { Dict } from "./en";

export const es: Dict = {
  lang: "es",
  paths: {
    home: "/es/",
    privacy: "/es/privacidad/",
    otherHome: "/",
    otherPrivacy: "/privacy/",
  },
  meta: {
    homeTitle: "Skiff: paleta de comandos y herramientas para desarrolladores",
    homeDescription:
      "Skiff es una extensión de código abierto para Chrome, Brave y Edge. Una paleta de comandos, un visor de JSON, un cliente de APIs y un inspector de peticiones para quien construye cosas.",
    privacyTitle: "Política de privacidad · Skiff",
    privacyDescription:
      "La extensión Skiff no tiene servidor ni analíticas. Esta página explica qué guarda en tu ordenador, para qué pide cada permiso y qué mide esta web.",
  },
  nav: {
    skip: "Saltar al contenido",
    label: "Principal",
    features: "Qué hace",
    install: "Instalar",
    privacy: "Privacidad",
    github: "GitHub",
    otherLang: "English",
    otherLangName: "Read in English",
  },
  hero: {
    title: "Una paleta de comandos para quien construye cosas.",
    lead: "Skiff vive en el panel lateral de tu navegador. Pulsa `Ctrl+Shift+K`, escribe lo que necesitas y pulsa `Enter`.",
    more: "Funciona en Chrome, Brave, Edge y cualquier otro navegador basado en Chromium, y es de código abierto.",
    primary: "Ver en GitHub",
    secondary: "Instalar desde el código",
    facts: ["Licencia MIT", "Manifest V3", "Chromium 114 o superior"],
    store: "Skiff todavía no está en la Chrome Web Store.",
  },
  palette: {
    label: "Demo de Skiff",
    placeholder: "Escribe un comando",
    inputLabel: "Buscar entre los comandos de la demo",
    listLabel: "Comandos",
    empty: "Ningún comando coincide.",
    note: "Es una demo. Tres comandos funcionan de verdad aquí; el resto necesitan la extensión.",
    copied: "En Skiff esto se copia al portapapeles. Aquí tienes uno:",
    demo: "Este necesita la extensión, porque trabaja con tus pestañas o con tu portapapeles.",
    commands: [
      { id: "uuid", kind: "uuid", label: "Copiar un UUID nuevo", group: "Herramientas de desarrollo" },
      { id: "timestamp", kind: "timestamp", label: "Copiar la marca de tiempo actual", group: "Herramientas de desarrollo" },
      { id: "secret", kind: "secret", label: "Copiar un secreto aleatorio", group: "DevOps y seguridad" },
      { id: "jwt", kind: "demo", label: "Decodificar el JWT del portapapeles", group: "Herramientas de desarrollo" },
      { id: "base64", kind: "demo", label: "Codificar el portapapeles en Base64", group: "Herramientas de desarrollo" },
      { id: "json", kind: "demo", label: "Dar formato al JSON del portapapeles", group: "Herramientas de desarrollo" },
      { id: "viewer", kind: "demo", label: "Abrir el visor de JSON", group: "Mesa de trabajo" },
      { id: "api", kind: "demo", label: "Abrir el cliente de APIs", group: "Mesa de trabajo" },
      { id: "inspector", kind: "demo", label: "Abrir el inspector de peticiones", group: "Mesa de trabajo" },
      { id: "mdlink", kind: "demo", label: "Copiar la pestaña como enlace Markdown", group: "Herramientas rápidas" },
      { id: "dup", kind: "demo", label: "Duplicar la pestaña", group: "Herramientas rápidas" },
      { id: "shot", kind: "demo", label: "Guardar una captura de la pestaña visible", group: "Herramientas rápidas" },
      { id: "mobile", kind: "demo", label: "Cambiar la ventana a tamaño móvil", group: "Herramientas rápidas" },
      { id: "clear", kind: "demo", label: "Borrar los datos del sitio y recargar", group: "Herramientas rápidas" },
      { id: "localhost", kind: "demo", label: "Abrir localhost:3000", group: "Enlaces" },
      { id: "daily", kind: "demo", label: "Abrir el espacio: Revisión diaria", group: "Espacios" },
      { id: "utm", kind: "demo", label: "Crear un enlace con UTM", group: "UTM" },
    ],
  },
  workbench: {
    title: "Una mesa de trabajo para lo que miras todo el día",
    intro:
      "La paleta abre una página propia con tres pestañas. No hace falta salir del navegador para leer un JSON, llamar a una API o ver qué recibe tu servidor de desarrollo.",
    tabsLabel: "Las tres herramientas de la mesa de trabajo",
    tabs: [
      {
        id: "json",
        name: "Visor de JSON",
        title: "Lee cualquier JSON como un árbol",
        text: "Pega, arrastra o abre un archivo y explóralo como un árbol plegable, con un color para cada tipo de valor.",
        points: [
          "Busca en las claves y en los valores.",
          "Copia la ruta de cualquier nodo, como `$.users[0].name`, o su valor.",
          "Da formato al texto o minifícalo. Si el JSON no es válido, te dice la línea y la columna.",
        ],
      },
      {
        id: "api",
        name: "Cliente de APIs",
        title: "Llama a una API sin salir del navegador",
        text: "Elige un método, añade cabeceras y un cuerpo, y pulsa Enviar (o `Ctrl+Enter`). Ves el estado, el tiempo, el tamaño, las cabeceras y el cuerpo con formato.",
        points: [
          "Guarda peticiones con un nombre y usa variables como `{{baseUrl}}` o `{{token}}`.",
          "Copia una petición como cURL, y exporta o importa tus peticiones guardadas.",
          "Las peticiones salen sin cookies y las respuestas no se guardan nunca.",
        ],
      },
      {
        id: "inspector",
        name: "Inspector de peticiones",
        title: "Mira qué recibe tu servidor de desarrollo",
        text: "Arranca un proxy inverso delante de tu servidor local, usa tu aplicación a través de él y cada petición aparece en una lista con su método, ruta, estado, tiempo, cabeceras y cuerpos.",
        points: [
          "Filtra la lista, copia una petición como cURL o envíala otra vez con un clic.",
          "Necesita un programa auxiliar pequeño, escrito en Rust, que instalas tú. Nada más en Skiff lo necesita.",
          "Solo http sin cifrar, y solo servidores de tu propio ordenador.",
        ],
      },
    ],
  },
  around: {
    title: "Y alrededor de la paleta",
    items: [
      {
        name: "Espacios",
        text: "Un conjunto guardado de URL que se abre como un grupo de pestañas con nombre. Empieza desde una plantilla, como una revisión diaria, un día de lanzamiento o un entorno de Astro o Laravel, y guarda notas rápidas en cada espacio.",
      },
      {
        name: "Stacks",
        text: "Activa Front end, Back end, Astro, Laravel, Node y TypeScript, DevOps, Seguridad o Git. Cada uno añade a la paleta sus enlaces de documentación, sus comandos habituales y sus herramientas.",
      },
      {
        name: "Tus propios comandos",
        text: "Añade los enlaces que abres cada día y los textos que pegas todo el rato.",
      },
      {
        name: "Creador de enlaces UTM",
        text: "Parte de la dirección de tu pestaña actual, enseña el resultado mientras escribes y recuerda tu última fuente, medio y campaña.",
      },
      {
        name: "Herramientas rápidas",
        text: "Copia la pestaña como enlace Markdown, duplícala o cierra las duplicadas, borra los datos del sitio y recarga, guarda una captura o cambia la ventana a tamaño móvil, tableta o portátil.",
      },
      {
        name: "Herramientas de desarrollo, DevOps y seguridad",
        text: "Codificación Base64 y de URL, decodificación de JWT, UUID, marcas de tiempo, secretos aleatorios y SHA-256. Trabajan sobre tu portapapeles y se ejecutan en tu máquina.",
      },
    ],
  },
  shots: {
    title: "En el panel lateral",
    text: "La paleta, los stacks y los espacios. Sigue el tema de tu sistema y habla inglés o español, según el idioma de tu navegador.",
    alts: ["Paleta de comandos de Skiff", "Stacks de Skiff", "Espacios de Skiff"],
  },
  install: {
    title: "Instálalo desde el código",
    intro:
      "Skiff todavía no está en la Chrome Web Store, así que se carga desde el código. Necesitas Node.js 20 o superior y un navegador basado en Chromium, versión 114 o superior.",
    codeLabel: "Comandos para compilar Skiff",
    copy: "Copiar",
    copied: "Copiado",
    stepsIntro: "Después, en tu navegador:",
    steps: [
      "Abre `chrome://extensions` (o `brave://extensions`, `edge://extensions`).",
      "Activa el **Modo desarrollador**.",
      "Pulsa **Cargar descomprimida** y elige la carpeta `dist`.",
      "Pulsa el icono de Skiff, o pulsa `Ctrl+Shift+K`.",
    ],
    shortcut: "Si el atajo no hace nada, puede que otra extensión lo esté usando. Puedes cambiarlo en `chrome://extensions/shortcuts`.",
    helperTitle: "El programa auxiliar es opcional",
    helperText:
      "Solo lo necesita el inspector de peticiones y, por ahora, solo está probado en Windows. Necesitas [Rust](https://rustup.rs). Abre la pestaña Inspector y te enseña el comando exacto para instalarlo. Más detalles en el [README del programa auxiliar](https://github.com/davidbc01/skiffbrowser/blob/master/helper/README.md).",
  },
  privacy: {
    title: "Qué hace con tus datos",
    text: "La extensión no tiene servidor ni analíticas, y no hace peticiones de red por sí sola. Tus espacios, stacks y peticiones guardadas se quedan en tu navegador. El cliente de APIs envía solo la petición que escribes, cuando pulsas Enviar, y sin cookies.",
    link: "Leer la política de privacidad",
  },
  roadmap: {
    title: "Hacia dónde va",
    intro: "Skiff crece paso a paso. Cada paso es una versión que puedes leer en el registro de cambios.",
    done: [
      "Panel lateral y paleta de comandos",
      "Espacios, con importación y exportación",
      "Icono, paleta de marca y temas claro y oscuro",
      "Inglés y español",
      "Herramientas rápidas y plantillas de espacios",
      "Perfiles de stacks y tus propios comandos",
      "Herramientas para desarrollo, DevOps y seguridad",
      "Creador de enlaces UTM y notas rápidas en cada espacio",
      "Visor de JSON en una página propia",
      "Cliente de APIs en la misma página",
      "Programa auxiliar en Rust, conectado con mensajería nativa",
      "Inspector de peticiones: un proxy inverso para tu servidor de desarrollo",
    ],
    next: "Una versión parcheada de Chromium, opcional y al final del todo",
    doneLabel: "Hecho",
    nextLabel: "Lo siguiente",
  },
  footer: {
    license: "Skiff es de código abierto, con licencia MIT.",
    links: {
      github: "GitHub",
      issues: "Informar de un problema",
      changelog: "Registro de cambios",
      privacy: "Política de privacidad",
    },
    credit: "Ideado y desarrollado por [davidbc01](https://davidbc01.com/)",
  },
  policy: {
    title: "Política de privacidad",
    updated: "Última actualización: 17 de diciembre de 2026",
    back: "Volver a la página principal",
    sections: [
      {
        h: "En pocas palabras",
        p: [
          "La extensión Skiff no recoge, envía ni vende tus datos personales. No tiene servidor, ni cuentas, ni anuncios, ni analíticas, y no hace peticiones de red por sí sola.",
          "Esta web, que es independiente de la extensión, cuenta las visitas con Vercel Web Analytics, sin cookies. La última sección antes de los permisos explica cómo.",
        ],
      },
      {
        h: "Qué guarda Skiff en tu ordenador",
        p: ["Skiff guarda estas cosas en tu navegador, sin cifrar:"],
        list: [
          "tus espacios y sus notas",
          "los stacks que has activado",
          "tus propios comandos",
          "tus últimos valores de UTM",
          "las peticiones y variables que eliges guardar en el cliente de APIs",
        ],
        p2: [
          "Estos datos no salen nunca de tu navegador. No guardes secretos de cuentas reales en las peticiones guardadas ni en las variables: usa tokens de prueba. Puedes borrar los datos quitando los elementos desde dentro de Skiff, o desinstalando la extensión.",
        ],
      },
      {
        h: "Qué no guarda Skiff",
        p: [
          "Las respuestas del cliente de APIs, el JSON que abres en el visor y las peticiones y respuestas del inspector no se guardan nunca ni se envían a ningún otro sitio. El inspector las mantiene solo en la memoria de su pestaña, y desaparecen cuando la cierras.",
        ],
      },
      {
        h: "Las peticiones que envías",
        p: [
          "El cliente de APIs envía solo la petición que escribes, cuando pulsas Enviar, a la dirección que eliges y sin cookies. El navegador te pide permiso para cada servidor por separado. El servidor que recibe la petición no forma parte de Skiff, así que se aplica su propia política de privacidad.",
        ],
      },
      {
        h: "Comprobaciones en otros servicios",
        p: [
          "Algunos comandos abren Security Headers, SSL Labs, Observatory, VirusTotal, PageSpeed, DNS Checker o la Wayback Machine en una pestaña nueva, con la dirección del sitio en el que estás. Solo se ejecutan cuando tú los eliges. La página que se abre pertenece a ese servicio, así que se aplica su propia política de privacidad.",
        ],
      },
      {
        h: "El programa auxiliar",
        p: [
          "El inspector de peticiones necesita un programa pequeño que instalas tú. Se ejecuta en tu ordenador, y solo puede iniciarlo la extensión Skiff con el id para el que lo instalaste. Su proxy escucha solo en tu propio ordenador (127.0.0.1) y solo reenvía a direcciones de tu propio ordenador. No envía nada a ningún otro sitio.",
        ],
      },
    ],
    site: {
      h: "Esta web",
      p: [
        "Esta web cuenta las visitas con Vercel Web Analytics, para saber qué páginas se leen. No usa cookies y no te sigue por otros sitios. A los visitantes solo se les distingue con un hash creado a partir de la petición, y ese hash se descarta a las 24 horas.",
        "Por cada visita a una página puede guardar la dirección de la página, de dónde vienes, el país y la región, el sistema operativo, el navegador y el tipo de dispositivo. Solo se usan cifras agregadas. Nada de esto llega a la extensión, y la extensión no envía nada a la web.",
        "La web está alojada en Vercel, que recibe tu petición cuando abres una página. Las fuentes las sirve la propia web, y la paleta de demostración se ejecuta en tu navegador y no envía nada. Los enlaces a GitHub llevan a un servicio con su propia política de privacidad.",
      ],
    },
    permissions: {
      h: "Para qué sirve cada permiso",
      head: ["Permiso", "Para qué se necesita"],
      rows: [
        ["sidePanel", "Muestra la paleta en el panel lateral del navegador."],
        ["tabs", "Abre, duplica, cierra y lee las pestañas que usan los comandos, los espacios y el creador de UTM."],
        ["tabGroups", "Abre un espacio como un grupo de pestañas con nombre."],
        ["storage", "Guarda en tu navegador tus espacios, stacks, comandos propios, peticiones guardadas, variables y últimos valores de UTM."],
        [
          "clipboardRead, clipboardWrite",
          "Copiar URL, enlaces y valores generados, transformar el texto del portapapeles y abrir el visor de JSON con el JSON que has copiado.",
        ],
        ["browsingData", "Borra las cookies y el almacenamiento del sitio actual. Solo se ejecuta cuando eliges ese comando."],
        [
          "nativeMessaging",
          "Habla con el programa auxiliar de Skiff, que instalas tú. No pasa nada hasta que lo instalas y arrancas el proxy desde la pestaña Inspector.",
        ],
        [
          "Opcional: otros sitios",
          "Solo se pide cuando una función lo necesita: todos los sitios la primera vez que haces una captura, y un servidor cada vez la primera vez que lo llamas desde el cliente de APIs.",
        ],
      ],
    },
    last: {
      h: "Cambios y preguntas",
      p: [
        "Si esta política cambia, cambia también la fecha de arriba, y el cambio aparece en el [registro de cambios](https://github.com/davidbc01/skiffbrowser/blob/master/CHANGELOG.md) del proyecto. Skiff es de código abierto, así que puedes leer exactamente qué hace en el [repositorio](https://github.com/davidbc01/skiffbrowser). Si tienes una pregunta, [abre una incidencia](https://github.com/davidbc01/skiffbrowser/issues).",
      ],
    },
  },
};
