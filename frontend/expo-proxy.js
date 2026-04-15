/**
 * Proxy server for Expo Go compatibility with Emergent platform
 * 
 * Problem: Metro bundler generates manifest URLs with :3000 port,
 * but externally the app is only accessible via HTTPS (port 443) through Emergent's proxy.
 * 
 * Solution: This proxy sits on port 3000, forwards to Metro on port 8081,
 * and rewrites manifest URLs to remove the port number.
 */

const http = require('http');
const { spawn } = require('child_process');

const PROXY_PORT = 3000;
const METRO_PORT = 8081;
const METRO_HOST = '127.0.0.1';

// Start Metro bundler in background
console.log('Starting Metro bundler on port', METRO_PORT, '...');
const metro = spawn('npx', ['expo', 'start', '--port', String(METRO_PORT)], {
  stdio: ['pipe', 'pipe', 'pipe'],
  env: { ...process.env },
  cwd: __dirname,
});

metro.stdout.on('data', (data) => {
  process.stdout.write('[Metro] ' + data.toString());
});

metro.stderr.on('data', (data) => {
  process.stderr.write('[Metro] ' + data.toString());
});

metro.on('close', (code) => {
  console.log('Metro process exited with code', code);
  process.exit(code || 1);
});

// Wait for Metro to start
function waitForMetro() {
  return new Promise((resolve) => {
    const check = () => {
      const req = http.request({
        hostname: METRO_HOST,
        port: METRO_PORT,
        path: '/status',
        method: 'GET',
        timeout: 2000,
      }, (res) => {
        resolve();
      });
      req.on('error', () => {
        setTimeout(check, 1000);
      });
      req.end();
    };
    check();
  });
}

// Rewrite URLs in manifest response
function rewriteManifestUrls(body, reqHost, reqProto) {
  try {
    const manifest = JSON.parse(body);
    const externalHost = reqHost.replace(/:3000$/, '').replace(/:8081$/, '');
    const proto = reqProto || 'https';
    
    // Fix launchAsset.url - replace Metro's internal URL with external URL
    if (manifest.launchAsset && manifest.launchAsset.url) {
      const bundlePath = manifest.launchAsset.url.replace(/^https?:\/\/[^/]+/, '');
      manifest.launchAsset.url = `${proto}://${externalHost}${bundlePath}`;
    }
    
    // Fix hostUri
    if (manifest.extra && manifest.extra.expoClient) {
      manifest.extra.expoClient.hostUri = externalHost;
    }
    
    // Fix debuggerHost
    if (manifest.extra && manifest.extra.expoGo) {
      manifest.extra.expoGo.debuggerHost = externalHost;
    }
    
    return JSON.stringify(manifest);
  } catch (e) {
    // If not JSON or parse error, return original
    return body;
  }
}

// Create proxy server
const proxy = http.createServer((clientReq, clientRes) => {
  const isManifestRequest = clientReq.headers['expo-platform'] || 
                            clientReq.headers['exponent-platform'];
  
  // Get the external host from various headers
  const forwardedHost = clientReq.headers['x-forwarded-host'] || clientReq.headers['host'] || '';
  const forwardedProto = clientReq.headers['x-forwarded-proto'] || 'https';
  
  const options = {
    hostname: METRO_HOST,
    port: METRO_PORT,
    path: clientReq.url,
    method: clientReq.method,
    headers: { ...clientReq.headers },
    timeout: 120000, // 2 min timeout for bundle compilation
  };
  
  // Set host to metro's local address
  options.headers['host'] = `${METRO_HOST}:${METRO_PORT}`;
  
  const proxyReq = http.request(options, (proxyRes) => {
    if (isManifestRequest) {
      // Buffer manifest response and rewrite URLs
      let body = '';
      proxyRes.on('data', (chunk) => { body += chunk; });
      proxyRes.on('end', () => {
        const rewritten = rewriteManifestUrls(body, forwardedHost, forwardedProto);
        
        // Copy headers but update content-length
        const headers = { ...proxyRes.headers };
        headers['content-length'] = Buffer.byteLength(rewritten);
        delete headers['transfer-encoding'];
        
        clientRes.writeHead(proxyRes.statusCode, headers);
        clientRes.end(rewritten);
      });
    } else {
      // Pass through non-manifest responses
      clientRes.writeHead(proxyRes.statusCode, proxyRes.headers);
      proxyRes.pipe(clientRes);
    }
  });
  
  proxyReq.on('error', (err) => {
    console.error('Proxy error:', err.message);
    clientRes.writeHead(502, { 'Content-Type': 'text/plain' });
    clientRes.end('Metro bundler not ready yet. Please try again in a few seconds.');
  });
  
  proxyReq.on('timeout', () => {
    proxyReq.destroy();
    clientRes.writeHead(504, { 'Content-Type': 'text/plain' });
    clientRes.end('Request timeout');
  });
  
  clientReq.pipe(proxyReq);
});

// Handle WebSocket upgrade (needed for hot reload)
proxy.on('upgrade', (clientReq, clientSocket, head) => {
  const options = {
    hostname: METRO_HOST,
    port: METRO_PORT,
    path: clientReq.url,
    method: 'GET',
    headers: {
      ...clientReq.headers,
      host: `${METRO_HOST}:${METRO_PORT}`,
    },
  };

  const proxyReq = http.request(options);
  
  proxyReq.on('upgrade', (proxyRes, proxySocket, proxyHead) => {
    clientSocket.write(
      `HTTP/${proxyRes.httpVersion} ${proxyRes.statusCode} ${proxyRes.statusMessage}\r\n` +
      Object.entries(proxyRes.headers).map(([k, v]) => `${k}: ${v}`).join('\r\n') + '\r\n\r\n'
    );
    if (proxyHead.length) clientSocket.write(proxyHead);
    proxySocket.pipe(clientSocket);
    clientSocket.pipe(proxySocket);
  });

  proxyReq.on('error', (err) => {
    console.error('WebSocket proxy error:', err.message);
    clientSocket.destroy();
  });

  proxyReq.end();
});

// Start proxy after Metro is ready
waitForMetro().then(() => {
  console.log('Metro is ready! Starting proxy on port', PROXY_PORT);
  proxy.listen(PROXY_PORT, '0.0.0.0', () => {
    console.log(`\n=== Expo Proxy Server ===`);
    console.log(`Proxy: http://0.0.0.0:${PROXY_PORT}`);
    console.log(`Metro: http://${METRO_HOST}:${METRO_PORT}`);
    console.log(`\nFor Expo Go, enter this URL manually:`);
    console.log(`https://4b609c9b-18f9-49e4-9650-c5b9be14d1a1.preview.emergentagent.com`);
    console.log(`========================\n`);
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Shutting down...');
  metro.kill('SIGTERM');
  proxy.close();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('Shutting down...');
  metro.kill('SIGTERM');
  proxy.close();
  process.exit(0);
});
