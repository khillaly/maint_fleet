# CHUB Maintenance Fleet — split and minify build

## Files
- `index.SOURCE.html`: extracted HTML source; loads minified assets.
- `style.css`: all four original CSS blocks combined in original order.
- `supabase-init.js`: Supabase adapter module.
- `loginbusy.js`: login busy overlay helpers.
- `app.js`: main application / fresh-version engine.
- `lang.js`: English/French language engine.
- `package.json`: reproducible local minification commands.

## Build on Windows (VS Code terminal / PowerShell)
1. Install Node.js LTS if `node --version` and `npm --version` do not work.
2. Open this folder in VS Code.
3. Run `npm install` (internet is required the first time).
4. Run `npm run build`.
5. Deploy `index.html`, the four `*.min.js` files, `style.min.css`, and your existing assets (`sw.js`, `version.json`, `manifest.json`, icons, etc.).

The source HTML already points to `style.min.css`, `supabase-init.min.js`, `loginbusy.min.js`, `app.min.js`, and `lang.min.js`; the build creates those files and minifies the HTML into `index.html`.

## Important notes
- The original CDN library tags, inert `type="text/plain"` update-notification block, and inline service-worker registration block are intentionally retained.
- Script order is preserved. The Supabase adapter remains `type="module"`; do not remove that attribute.
- Keep the existing `sw.js` and `version.json` alongside the deployed files. Update the service-worker cache list and version there to include the new minified asset names. Those two files were not included in the upload, so they have not been edited here.
- Do not publish the source files if you only want to deploy the minified build. Keep them backed up privately for future edits.
- Minification is not encryption or a security boundary. Keep database access protected by Supabase RLS policies; the anon key in browser code is expected to be public.

## Quick test
Use VS Code Live Server or a local HTTP server (not `file://`). Test login, role permissions, data loading/saving, language switching, QR generation/printing, PDF exports, offline behavior, and service-worker updates before deploying. Check DevTools Console and Network for 404s.
