// Serve the two standalone games unchanged, with a site-relative link from the album.
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';

const root = new URL('../', import.meta.url);
const site = new URL('.work/pages/', root);
const game = '键帽邮局-优化预览.html';
const album = await readFile(new URL('八岛点灯册.html', root), 'utf8');
const shell = await readFile(new URL('optimized/overlay/shell.html', root), 'utf8');
const icon = shell.match(/<link rel="icon" href="data:[^"]+">/)?.[0];
assert.ok(icon, 'The album needs the same embedded favicon as the game');
const link = 'href="./' + game + '"';
assert.equal(album.split(link).length, 2, 'Expected one link back to the optimized game');
assert.equal((album.match(/data:image\/webp;base64,/g) || []).length, 16, 'Expected eight pairs of island views');
const onlineAlbum = album.replace(link, 'href="../"').replace('</title>', () => '</title>\n' + icon);

for (const dir of ['original/', 'album/']) {
  await mkdir(new URL(dir, site), {recursive: true});
}
await Promise.all([
  writeFile(new URL('.nojekyll', site), ''),
  copyFile(new URL(game, root), new URL('index.html', site)),
  copyFile(new URL('键盘上的小世界.html', root), new URL('original/index.html', site)),
  writeFile(new URL('album/index.html', site), onlineAlbum),
]);
console.log('Pages ready in .work/pages/ (optimized, original, album).');
