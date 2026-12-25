// 从模块化源码生成可直接双击打开的 classic script 版本。
// 用法：node scripts/build-standalone.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const entry = join(root, 'safety-dashboard/app.js');
const bundle = join(root, 'safety-dashboard/bundle.js');
const devHtml = join(root, 'safety-dashboard.html');
const standaloneHtml = join(root, 'standalone.html');
const require = createRequire(import.meta.url);

const localEsbuild = join(root, '.tmp/site-display/node_modules/esbuild');
let esbuild;
try {
    esbuild = require(existsSync(localEsbuild) ? localEsbuild : 'esbuild');
} catch {
    execFileSync('npx', ['--yes', 'esbuild', entry, '--bundle', '--format=iife', '--target=es2020', `--outfile=${bundle}`], { stdio: 'inherit' });
}

if (esbuild) {
    await esbuild.build({
        entryPoints: [entry],
        bundle: true,
        format: 'iife',
        target: ['es2020'],
        outfile: bundle,
        logLevel: 'warning'
    });
}

const html = readFileSync(devHtml, 'utf8');
const moduleTag = '<script type="module" src="safety-dashboard/app.js"></script>';
const classicTag = '<script src="safety-dashboard/bundle.js"></script>';
if (!html.includes(moduleTag)) throw new Error('未在 safety-dashboard.html 中找到模块入口脚本标签');
writeFileSync(standaloneHtml, html.replace(moduleTag, classicTag), 'utf8');
console.log('已生成 safety-dashboard/bundle.js 与 standalone.html（可直接双击打开）');
