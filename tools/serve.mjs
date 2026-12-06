// Windowsで試作を開くためのローカル専用サーバー。追加パッケージは不要。
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const types = {html:'text/html', css:'text/css', js:'text/javascript', json:'application/json',
  webmanifest:'application/manifest+json', png:'image/png'};
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const file = path === '/' ? 'index.html' : path.slice(1);
  const publicFile = /^(index\.html|sw\.js|manifest\.webmanifest|icons\/[\w-]+\.png|css\/[\w-]+\.css|js\/[\w-]+\.js|data\/(words\/)?[\w-]+\.json)$/;
  if (!publicFile.test(file)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(new URL(file, root));
    response.writeHead(200, {'Content-Type': types[file.split('.').pop()]+'; charset=utf-8'});
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
const port = Number(process.argv[2] ?? 4173);
server.listen(port,'127.0.0.1',() => console.log('http://127.0.0.1:'+port+'/'));
