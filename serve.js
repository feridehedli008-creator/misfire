// Local preview: node serve.js, then open http://localhost:4173
const http = require('http'), fs = require('fs'), path = require('path');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
http.createServer((q, r) => {
  const f = path.join(__dirname, path.normalize('/' + decodeURIComponent(q.url.split('?')[0])).replace(/[\\/]$/, '/index.html'));
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'text/plain' }); r.end(e ? 'Not found' : d); });
}).listen(4173, '127.0.0.1');
