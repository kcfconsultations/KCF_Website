# KCF Consulting

Static React/Vite website for Katalyst Consulting Forum.

## Local Development

```bash
npm install
npm run dev
```

## Static Build

```bash
npm run build
npm run preview
```

The production artifact is generated in `dist/`.

## Cloudflare Pages

Use these settings:

- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: repository root
- Environment variables: none required

`public/_redirects` provides the SPA fallback and `public/_headers` adds basic static asset/cache headers. The stock ticker uses a bundled static snapshot, so the deployed site does not need the Express API in `server/`.

## Legacy Local API

The `server/` folder contains the previous local stock ticker API. It is not required for Cloudflare static hosting.
