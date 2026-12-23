import { build, transform } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (name, enc='utf8') => readFile(join(root, name), enc);
const debug = process.argv.includes('--debug');
const files = await build({
  absWorkingDir: root,
  loader:{'.jpg':'dataurl'},
  entryPoints: ['src/main.mjs'], bundle: true, format:'iife', platform:'browser',
  write: false, minify: !debug, legalComments: 'eof', target:['chrome108','firefox111','safari16'],
  charset:'utf8', define:{ __DEV__: String(debug) },
});
const [shell, css, title, text, ...licenses] = await Promise.all([
  read('src/shell.html'), read('src/style.css'),
  read('node_modules/@fontsource/zcool-kuaile/files/zcool-kuaile-chinese-simplified-400-normal.woff2','base64'),
  read('node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2','base64'),
  ...['three','@fontsource/zcool-kuaile','@fontsource-variable/nunito'].map(pkg => read('node_modules/'+pkg+'/LICENSE')),
]);
const styles = await transform(css, {loader:'css',minify:!debug,charset:'utf8'});
const sections = await Promise.all(['paper','jam','boats','finale','workshop','visit','darkroom','echo'].map(name=>read('src/'+name+'.css')));
const panels = await transform(sections.join('\n'),{loader:'css',minify:!debug,charset:'utf8'});
const html = shell
  .replace('<!--PANELS-->',()=>'<style>'+panels.code+'</style>')
  .replace('<!--LICENSES-->', () => '<!--\n'+licenses.join('\n\n').replaceAll('-->', '-- >')+'\n-->')
  .replace('<!--STYLE-->', () => '<style>'+styles.code.replaceAll('TITLE_WOFF2',title).replaceAll('TEXT_WOFF2',text)+'</style>')
  .replace('<!--BUNDLE-->', () => '<script>'+files.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>');
if (/<(?:link|script|img) [^>]*(src|href)=["']https?:/i.test(html)) throw Error('Unexpected external dependency');
const out = debug ? '.work/debug.html' : '键盘上的小世界.html';
if (debug) await mkdir(join(root,'.work'),{recursive:true});
await writeFile(join(root, out), html);
console.log('Built ' + out + ' (' + (Buffer.byteLength(html)/1048576).toFixed(2) + ' MiB)');
