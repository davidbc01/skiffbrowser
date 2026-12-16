# Skiff

[![CI](https://github.com/davidbc01/skiffbrowser/actions/workflows/ci.yml/badge.svg)](https://github.com/davidbc01/skiffbrowser/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)

Herramientas para desarrolladores y emprendedores dentro del navegador. Código abierto, hecho para aprender en público.

Hoy es una extensión para navegadores basados en Chromium (Chrome, Brave, Edge...). La idea a largo plazo es acercarse a un navegador pensado para quien construye cosas, paso a paso y sin forzar nada.

> Estado: en desarrollo temprano. Todavía no está publicada en ninguna tienda.

## Qué hace ahora

- **Paleta de comandos** en el panel lateral, con atajo `Ctrl+Shift+K`.
- **Espacios por proyecto**: guarda las URLs de un proyecto (localhost, repo, despliegue, documentación) y ábrelas todas de un clic, agrupadas en pestañas con el nombre del proyecto.
- **Importar y exportar** tus espacios en un archivo JSON, para llevarlos a otro equipo o no perderlos al reinstalar.
- Comandos rápidos: abrir `localhost:3000` y `localhost:5173`, copiar la URL actual, duplicar la pestaña.

## Instalación

Todavía hay que compilarla tú:

    git clone https://github.com/davidbc01/skiffbrowser.git
    cd skiffbrowser
    npm install
    npm run build

Después:

1. Abre la página de extensiones de tu navegador (`chrome://extensions` o `brave://extensions`).
2. Activa el **modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige la carpeta `dist`.
4. Fija la extensión y pulsa su icono para abrir el panel.

## Cómo usarlo

- **Paleta:** escribe para filtrar, flechas para moverte, `Enter` para ejecutar y `Esc` para limpiar.
- **Espacios:** en la pestaña "Espacios" crea uno con un nombre y una URL por línea. Si no pones protocolo, se usa `http` para localhost y `https` para el resto. Luego ábrelo desde ahí o desde la paleta con "Abrir espacio: ...".
- **Importar y exportar:** los botones de arriba de la pestaña "Espacios" guardan y cargan un archivo `.json`. Al importar, si ya existe un espacio con el mismo nombre, se actualizan sus URLs en lugar de duplicarlo.

## Hoja de ruta

- [x] Panel lateral y paleta de comandos
- [x] Espacios por proyecto
- [x] Icono y presentación de la extensión
- [x] Importar y exportar espacios
- [ ] Herramientas de desarrollo: cliente de API, visor de JSON, viewports, capturas
- [ ] Programa auxiliar en Rust para un inspector de peticiones local
- [ ] Explorar un fork parcheado de Chromium

## Por qué una extensión y no un fork

Mantener un fork de Chromium exige publicar actualizaciones de seguridad casi cada semana. Para un proyecto personal es mucha carga, así que primero se construye el valor (el flujo de trabajo) como extensión y solo se plantea el fork si de verdad hace falta.

## Desarrollo

    npm run build        # compila en dist/
    npm run typecheck    # comprueba los tipos
    npm run icons        # regenera los iconos de la extensión

Más detalles en [CONTRIBUTING.md](CONTRIBUTING.md).

## Licencia

[MIT](LICENSE)