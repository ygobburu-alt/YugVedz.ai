# Living Textbook (prototype)

Scan a textbook page and explore it: move its figures, ask questions, follow a branching story, and take a short quiz. Learning support for neurodivergent students is part of the core design.

**This is a mocked prototype.** Page recognition, tutor answers and the page library are simulated. There is no AI service, server or account.

## Run it

```
npm install
npm run dev
```

Open http://localhost:5173. Cameras work on `localhost`; on a phone the app must be served over HTTPS.

`npm test` checks the prism optics. `npm run build` type-checks and builds.

## Read next

The project context is in [`temp/`](temp): vision, features, neuroinclusion, experience, architecture, and content and media (including how to add sample videos).

## Deployment

Every push to `main` runs the tests and publishes to GitHub Pages: https://ygobburu-alt.github.io/YugVedz.ai/

In the repository settings, Pages > Source must be set to "GitHub Actions".
