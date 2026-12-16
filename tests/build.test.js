import {before, test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';
before(() => execFileSync(process.execPath, ['build.js']));

test('published artifact resolves every local module and stylesheet with a content hash',()=>{const html=fs.readFileSync('_site/index.html','utf8');const sources=[...html.matchAll(/(?:src|href)="([^"#]+\.(?:js|css))"/g)].map(v=>v[1]);assert.equal(sources.length,2);for(const file of sources){assert.match(file,/\.[a-f0-9]{12}\./);assert.ok(fs.existsSync(path.join('_site',file)));}for(const file of fs.readdirSync('_site').filter(v=>v.endsWith('.js'))){for(const match of fs.readFileSync(path.join('_site',file),'utf8').matchAll(/from\s+['"]\.\/([^'"]+)['"]/g))assert.ok(fs.existsSync(path.join('_site',match[1])),`missing ${match[1]}`);}});

test('the studio render follows the asset hash and is embedded offline', () => {
  const html = fs.readFileSync('_site/index.html', 'utf8');
  const match = html.match(/src="(assets\/[0-9a-f]{12}\/sedan-studio\.webp)"/);
  assert.ok(match);
  const image = fs.readFileSync('_site/' + match[1]);
  const built = JSON.parse(execFileSync(process.execPath, ['tools/build-offline.mjs']));
  const offline = fs.readFileSync(built.file, 'utf8');
  assert.ok(offline.includes('src="data:image/webp;base64,' + image.toString('base64') + '"'));
  assert.ok(!offline.includes('src="assets/'));
});
