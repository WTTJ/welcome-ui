# Welcome UI

![Welcome UI Logo](https://github.com/user-attachments/assets/e7df47fd-e6c8-462a-ac09-d052d67555bc)

Welcome to the _Welcome UI library_ created by [Welcome to the jungle](https://www.welcometothejungle.com), a customizable design system with react, typescript, tailwindcss and ariakit.

Here you'll find all the core components you need to create a delightful webapp.

🌴 [Discover all the components](https://welcome-ui.com)

---

## Installation

1 - Install the `welcome-ui` package and **peer dependencies** listed below:

```bash
yarn add welcome-ui tailwindcss react@^19.0.0
```

```bash
yarn add postcss --dev
```

2 - Add dependencies for vite project

```bash
yarn add @tailwindcss/vite sass-embedded --dev
```

3 - Add on your vite config tailwindcss plugin

```bash
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    tailwindcss(),
  ],
})
```

## Import library & Theme

On your theme or global css import:

- TailwindCSS
- Welcome UI Theme

```css
@import 'tailwindcss';

@import 'welcome-ui/theme.css';
```

## Enjoy! 🌞

```jsx
import { Button } from 'welcome-ui/Button'

return <Button>Ok let's go</Button>
```

## Components workflow (inside vs outside WUI)

For explicit guidance on writing components inside WUI and consuming them outside WUI, see:

- [components-workflow.mdx](../components-workflow.mdx)

## Develop on local

1. Install

```bash
yarn
```

2. Start documentation website

```bash
yarn start
```

3. and go to http://localhost:3020

## How to release

Production releases are automated with [release-please](https://github.com/googleapis/release-please). Alpha and development releases are still started by hand.

### Release process

#### How to release

##### Production

(ex: **7.1.0**):

1. Merge your PRs on `main` with a [Conventional Commits](https://www.conventionalcommits.org) title: `fix:` bumps the patch version, `feat:` the minor, `feat!:` the major. Only commits that change `lib/` count.
2. release-please opens a `chore(main): release X.Y.Z` PR and keeps it up to date with the version and `lib/CHANGELOG.md`.
3. Merge that PR: the tag and the GitHub release are created, then the CI publishes to npm.

Do not bump the version or push a `vX.Y.Z` tag by hand.

##### Alpha

(ex: **7.1.0-alpha.0**)

Generate an alpha release for broader team testing:

```bash
yarn release:alpha
```

##### Development

(ex: **dev.1738060597**)

Create a development release based on the current timestamp for quick testing of pre-release features:

```bash
yarn release:dev
```

### About the CI

The CI will trigger on tags to build the packages and then push them to the npm registry
