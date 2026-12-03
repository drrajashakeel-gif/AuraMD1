# Add MCP to your existing static Vercel project

This package is intended to be **added alongside your existing `index.html`**. Do not replace or delete your current `index.html`.

## 1. Add the API file

Copy the `api` folder from this package into the root of your existing GitHub repository, so the structure looks like:

```
index.html
api/
  mcp.ts
```

If your repository already has a `package.json`, keep it and add the dependencies below to its existing `dependencies` object. Do not overwrite your existing package file.

## 2. Add these dependencies

```json
{
  "@modelcontextprotocol/sdk": "^1.0.0",
  "zod": "^3.23.8"
}
```

Merge those entries into the existing `dependencies` object; do not paste a second `package.json` over your existing one. If the project has no `package.json`, create one with these dependencies and a normal Vercel-compatible project setup before deploying.

## 3. Commit and redeploy

Commit the added `api/mcp.ts` file and dependency changes. Vercel should detect the `/api/mcp` serverless function. The endpoint will be:

`https://YOUR-VERCEL-DOMAIN.vercel.app/api/mcp`

## Important limitations

- This is a minimal MCP testing scaffold, not a production clinical system.
- The tools return structured checklists and official guideline portals. They do not perform live guideline retrieval, validated risk calculation, diagnosis, or prescribing.
- Do not send identifiable patient information.
- The existing site must be deployed on Vercel with Node.js serverless functions enabled. If the project is configured as a purely static deployment or has incompatible build settings, Vercel may not build the API route as expected.
- Test the endpoint with an MCP-compatible client/Inspector; opening the URL in a normal browser is not a valid MCP functionality test.
