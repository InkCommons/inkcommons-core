import { build } from 'esbuild';
import { readdirSync, readFileSync, copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { scopeCss, unscopedSelectors } from './scope-css.mjs';
import { execFileSync } from 'node:child_process';
mkdirSync('dist', { recursive: true });
const notices = readdirSync('THIRD-PARTY-LICENSES').sort().map(name => readFileSync(`THIRD-PARTY-LICENSES/${name}`, 'utf8').replaceAll('*/', '* /')).join('\n\n');
for (const [outfile, hostOnly] of [['dist/editor.js', false], ['dist/editor-host.js', true]]) {
  await build({ entryPoints: ['src/editor/index.ts'], bundle: true, format: 'esm', platform: 'browser', target: 'es2022', outfile, minify: hostOnly, define: { INKCOMMONS_HOST_STORAGE_ONLY: String(hostOnly) }, loader: { '.b64': 'text', '.css': 'text' }, banner: { js: `/*!\n${notices}\n*/` }, logLevel: 'info' });
}
await build({ entryPoints: ['src/rulings/index.ts'], bundle: true, format: 'esm', platform: 'neutral', target: 'es2022', outfile: 'dist/rulings.js', logLevel: 'info' });
await build({ entryPoints: ['src/index.ts'], bundle: true, format: 'esm', platform: 'browser', target: 'es2022', outfile: 'dist/index.js', logLevel: 'info' });
copyFileSync('src/editor/app/styles.css', 'dist/styles.css');
copyFileSync('src/editor/draw/ink-timeline.css', 'dist/timeline.css');
// EMBED-028: the stylesheet for a host page, every rule confined to the editor's elements.
const hostCss = `/* @inkcommons/core editor styles for a host page: generated from styles.css by scripts/scope-css.mjs. */\n${scopeCss(readFileSync('src/editor/app/styles.css', 'utf8'))}${scopeCss(readFileSync('src/editor/draw/ink-timeline.css', 'utf8'))}`;
const loose = unscopedSelectors(hostCss);
if (loose.length) throw new Error(`host.css: selectors not confined to the editor: ${loose.slice(0, 5).join(' | ')}`);
writeFileSync('dist/host.css', hostCss);
execFileSync('npx', ['tsc', '--project', 'tsconfig.json'], { stdio: 'inherit' });
