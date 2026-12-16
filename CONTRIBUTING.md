# Contribuir a Skiff

Gracias por el interés. Skiff es un proyecto personal para aprender en público, así que todo es bienvenido: ideas, errores y código.

## Preparar el entorno

    git clone https://github.com/davidbc01/skiffbrowser.git
    cd skiffbrowser
    npm install
    npm run build

Después, carga la carpeta `dist` desde la página de extensiones del navegador (modo de desarrollador, "Cargar descomprimida"). Tras cada cambio, ejecuta `npm run build` y recarga la extensión.

## Flujo de trabajo

- Una rama por cada cambio, creada desde `master`.
- Mensajes de commit con prefijo: `feat:`, `fix:`, `docs:`, `chore:`.
- Antes de abrir una PR, ejecuta `npm run typecheck` y `npm run build`.
- Pull requests pequeñas y centradas en una sola cosa.

## Ideas y errores

Abre un issue con la plantilla que corresponda. Si no estás seguro de si algo encaja, pregunta antes de escribir código.