const http = require('node:http');

// A tiny web server that says whether the shop is open
function startStatusPage(port, isOpen) {
  const server = http.createServer((req, res) => {
    res.statusCode = req.url === '/status' ? 200 : 404;
    res.end(req.url === '/status' ? (isOpen() ? 'open' : 'closed') : 'not found');
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

module.exports = { startStatusPage };
