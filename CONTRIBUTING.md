# Contributing to Skiff

Thanks for your interest. Skiff is a personal project built to learn in public, so everything is welcome: ideas, bug reports and code.

## Set up

    git clone https://github.com/davidbc01/skiffbrowser.git
    cd skiffbrowser
    npm install
    npm run build

Then load the `dist` folder from your browser's extensions page (Developer mode, "Load unpacked"). After each change, run `npm run build` and reload the extension.

## Workflow

- One branch per change, created from `master`.
- Commit messages with a prefix: `feat:`, `fix:`, `docs:`, `chore:`.
- Before opening a PR, run `npm run typecheck` and `npm run build`.
- Small pull requests focused on one thing.

## Translations

All user-facing text lives in `extension/_locales/<lang>/messages.json`. English (`en`) is the default and every key must exist in every language. To add a language, copy the `en` folder, translate the `message` values and keep the `placeholders` as they are.

## Ideas and bugs

Open an issue using the matching template. If you are not sure something fits, ask before writing code.