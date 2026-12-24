// Substitute the optimized modules at build time, leaving src/ and the original HTML intact.
import { build, transform } from 'esbuild';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, dirname, basename } from 'node:path';

const here = fileURLToPath(new URL('./',import.meta.url));
const root = fileURLToPath(new URL('../', import.meta.url));

const overlay=join(here,'overlay'), src=join(root,'src');
const baseline=process.argv.includes('--baseline');
const changed=new Set(baseline?[]:await readdir(overlay));
const read=(name, enc='utf8')=>readFile(name.startsWith('src/') && changed.has(basename(name))
  ?join(overlay,basename(name)):join(root,name),enc);
const changes={
  name:'post-preview',
  setup(ctx){
    ctx.onResolve({filter:/^\.\/[\w-]+\.mjs$/},args=>{
      if(args.resolveDir===src && changed.has(basename(args.path)))return {path:join(src,basename(args.path))};
    });
    ctx.onLoad({filter:/\.mjs$/},async ({path})=>{
      if(dirname(path)!==src||!changed.has(basename(path)))return;
      return {contents:await readFile(join(overlay,basename(path)),'utf8'),loader:'js',resolveDir:src};
    });
  },
};
const debug = process.argv.includes('--debug');
const files = await build({
  absWorkingDir: root, plugins:[changes],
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
const out = debug ? '.work/optimized-debug.html' : '键帽邮局-优化预览.html';
if(baseline){
  const original=await read(debug?'.work/debug.html':'键盘上的小世界.html');
  if(original!==html)throw Error('Not byte-identical to the original');
  console.log('Original matches with all overlays disabled.');
}else if(process.argv.includes('--check')){
  if(await readFile(join(root,out),'utf8')!==html)throw Error('Preview is not in sync with the overlays.');
  console.log('Verified '+out);
}else{
  if(debug)await mkdir(join(root,'.work'),{recursive:true});
  await writeFile(join(root,out), html);
  console.log('Built ' + out + ' (' + (Buffer.byteLength(html)/1048576).toFixed(2) + ' MiB)');
}
