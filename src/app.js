'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { AppError, NotFoundError, ValidationError } = require('./errors');

const MAX_BODY_BYTES = 100 * 1024;
const INDEX_PATH = path.join(__dirname, '..', 'public', 'index.html');

function send(res, status, body) {
  if (status === 204) {
    res.writeHead(204);
    return res.end();
  }
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new ValidationError([{ field: 'body', message: 'Corpo da requisição muito grande' }]));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (raw.trim() === '') return resolve({});
      try {
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('not an object');
        }
        resolve(parsed);
      } catch {
        reject(new ValidationError([{ field: 'body', message: 'JSON inválido' }]));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Cria o servidor HTTP (sem chamar listen) para permitir testes de integração
 * em porta efêmera.
 */
function createApp(service, { enableTestRoutes = false } = {}) {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const { pathname } = url;
      const method = req.method;

      if (method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
        const html = fs.readFileSync(INDEX_PATH);
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(html);
      }

      if (method === 'GET' && pathname === '/api/health') {
        return send(res, 200, { status: 'ok' });
      }

      if (method === 'GET' && pathname === '/api/stats') {
        return send(res, 200, service.stats());
      }

      if (enableTestRoutes && method === 'POST' && pathname === '/api/test/reset') {
        service.reset();
        return send(res, 204);
      }

      if (pathname === '/api/tasks') {
        if (method === 'GET') {
          const status = url.searchParams.get('status') ?? undefined;
          const priority = url.searchParams.get('priority') ?? undefined;
          return send(res, 200, service.list({ status, priority }));
        }
        if (method === 'POST') {
          const body = await readJsonBody(req);
          return send(res, 201, service.create(body));
        }
      }

      const match = pathname.match(/^\/api\/tasks\/([^/]+)$/);
      if (match) {
        const id = match[1];
        if (method === 'GET') return send(res, 200, service.get(id));
        if (method === 'PATCH') {
          const body = await readJsonBody(req);
          return send(res, 200, service.update(id, body));
        }
        if (method === 'DELETE') {
          service.remove(id);
          return send(res, 204);
        }
      }

      throw new NotFoundError('Rota não encontrada');
    } catch (err) {
      if (err instanceof AppError) {
        return send(res, err.status, { error: err.message, details: err.details });
      }
      console.error(err);
      return send(res, 500, { error: 'Erro interno do servidor', details: [] });
    }
  });
}

module.exports = { createApp };
