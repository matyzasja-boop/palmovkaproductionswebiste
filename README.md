# Palmovka Productions website

## Cloudflare Workers deployment

This is a static website. The existing `wrangler.jsonc` points Workers Static Assets
at the project root (`"."`), so deploy from this directory:

```bash
npx wrangler deploy --dry-run
npx wrangler deploy
```

Before deploying, make sure the dry-run asset list does not contain repository
metadata or private configuration files. The `.assetsignore` file excludes `.git`,
environment files, `node_modules`, and development-only project files.

The uploaded ZIP did not contain a `.git` directory. A normal local Git checkout
does contain `.git`, which is why the ignore rules are important when deploying
from the repository root.

## Important: domain availability

These project-file changes prevent accidental publication of repository metadata;
they do not, by themselves, repair a DNS, domain, browser, or network connection
problem. After deployment, check the custom domain and the Worker `workers.dev`
address separately. If both fail, inspect the Worker deployment and Cloudflare
status; if only the custom domain fails, inspect the domain's DNS and custom-domain
configuration. Do not assume a blocklist is responsible without DNS evidence.
