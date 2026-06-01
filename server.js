const http = require('http');
const fs = require('fs');
const path = require('path');
const root = 'D:/Project/atlascore';

const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

http.createServer((req, res) => {
  let filePath = root + req.url.split('?')[0];
  if (filePath.endsWith('/')) filePath += 'index.html';
  try {
    const data = fs.readFileSync(filePath);
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': types[ext] || 'text/plain' });
    res.end(data);
  } catch (e) {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(8095, () => console.log('Server ready on http://localhost:8095'));
