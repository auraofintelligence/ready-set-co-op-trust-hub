import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
const load = async file => (await readFile(new URL(file,import.meta.url),'utf8')).replaceAll('\r\n','\n');
const data = async (path, type) => 'data:'+type+';base64,'+(await readFile(new URL(path,import.meta.url))).toString('base64');
const hash = text => "'sha256-"+createHash('sha256').update(text).digest('base64')+"'";
if (!process.argv[2]?.endsWith('.html')) throw new Error('Supply an output HTML path outside the project.');
const {window} = new JSDOM(await load('../index.html'),{url:'https://readysetco-op.com/'});
const section = window.document.getElementById('take-part');
for (const link of section.querySelectorAll('a')) link.setAttribute('href',link.href);
for (const img of section.querySelectorAll('img')) img.src=await data('../'+img.getAttribute('src'),'image/webp');
const font='../assets/fonts/archivo-var.woff2';
const css=(await load('pilot.css')).replace(font,await data(font,'font/woff2'))+'\n'+await load('../participate.css');
const js = await load('pilot.js');
const html = (await load('index.html')).replace('STYLE_SCRIPT','style-src '+hash(css)+'; script-src '+hash(js))
  .replaceAll('LOGO',await data('../assets/ready-setco-tide-192.png','image/png'))
  .replace('CSS_HERE',()=>css).replace('JS_HERE',()=>js).replace('START_SECTION',()=>section.outerHTML)
  .replace('</html>','<!-- Archivo font licence\n'+await load('../assets/fonts/OFL.txt')+'-->\n</html>');
if (/\u2014|&(?:mdash|#8212|#x2014);|\.\.\/assets\//i.test(html)) throw new Error('Check portable content');
await writeFile(process.argv[2],html);
window.close();
