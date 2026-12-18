# 0001: Static site, GitHub Pages, Playwright + axe for tests

- Decided: plain HTML/CSS/JS, no build step, hosted on GitHub Pages; npm is used only for dev/test tooling (`@playwright/test`, `@axe-core/playwright`), pinned to exact versions. The site loads no npm packages.
- Why: set by the approved plan and story RS-1.
- Alternatives: a framework or bundler (rejected: out of ground rules).
