const http = require('http');
const fs = require('fs');
const path = require('path');
const PORT = process.env.PORT || 4102;
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json' };
let vaults = [{ id: 'ORBIT-101', title: 'Soroban DEX Audit', amount: 12000, asset: 'USDC', state: 'FUNDED', history: ['Vault initialized & funded with 12,000 USDC'] }];
http.createServer((req, res) => {
  if (req.url === '/api/health') { res.writeHead(200, {'Content-Type':'application/json'}); return res.end(JSON.stringify({ status:'ok', network:'stellar-testnet-sim' })); }
  if (req.url === '/api/vaults') { res.writeHead(200, {'Content-Type':'application/json'}); return res.end(JSON.stringify({ vaults })); }
  const file = path.join(__dirname, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
  if (fs.existsSync(file) && fs.statSync(file).isFile()) { res.writeHead(200, {'Content-Type': MIME[path.extname(file)] || 'text/plain'}); return fs.createReadStream(file).pipe(res); }
  res.writeHead(404); res.end('Not Found');
}).listen(PORT, () => console.log(`OrbitEscrow running at http://localhost:${PORT}`));
