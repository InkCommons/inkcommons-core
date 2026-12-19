import { build } from 'esbuild';
import { readdirSync, readFileSync, copyFileSync, mkdirSync } from 'node:fs';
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
execFileSync('npx', ['tsc', '--project', 'tsconfig.json'], { stdio: 'inherit' });
