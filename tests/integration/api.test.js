'use strict';

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../../src/app');
const { TaskService } = require('../../src/taskService');
const { InMemoryTaskRepository } = require('../../src/taskRepository');

/**
 * Integração da camada HTTP: servidor real em porta efêmera + serviço + repositório reais.
 * Não depende de navegador e roda em milissegundos.
 */
describe('Integração API HTTP', () => {
  let server;
  let base;
  let service;

  before(async () => {
    service = new TaskService(new InMemoryTaskRepository());
    server = createApp(service, { enableTestRoutes: true });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => service.reset());

  const call = async (method, path, body, rawBody) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers };
  };

  it('CT-I07 GET /api/health responde 200 com status ok', async () => {
    const res = await call('GET', '/api/health');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: 'ok' });
  });

  it('CT-I08 POST /api/tasks com dados válidos responde 201 e devolve a tarefa criada', async () => {
    const res = await call('POST', '/api/tasks', { title: 'Estudar Jest', priority: 'alta' });
    assert.equal(res.status, 201);
    assert.match(res.headers.get('content-type'), /application\/json/);
    assert.equal(res.body.id, 1);
    assert.equal(res.body.title, 'Estudar Jest');
    assert.equal(res.body.done, false);
  });

  it('CT-I09 POST /api/tasks com título curto responde 400 com detalhes por campo', async () => {
    const res = await call('POST', '/api/tasks', { title: 'ab' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'Dados inválidos');
    assert.equal(res.body.details[0].field, 'title');
  });

  it('CT-I10 POST /api/tasks com título duplicado pendente responde 409', async () => {
    await call('POST', '/api/tasks', { title: 'Tarefa repetida' });
    const res = await call('POST', '/api/tasks', { title: 'tarefa REPETIDA' });
    assert.equal(res.status, 409);
    assert.match(res.body.error, /já existe/i);
  });

  it('CT-I11 POST /api/tasks com JSON malformado responde 400', async () => {
    const res = await call('POST', '/api/tasks', undefined, '{titulo: sem aspas');
    assert.equal(res.status, 400);
    assert.equal(res.body.details[0].message, 'JSON inválido');
  });

  it('CT-I12 GET /api/tasks lista tudo e aplica filtros por status e prioridade', async () => {
    await call('POST', '/api/tasks', { title: 'Alpha', priority: 'alta' });
    const b = await call('POST', '/api/tasks', { title: 'Beta', priority: 'baixa' });
    await call('PATCH', `/api/tasks/${b.body.id}`, { done: true });

    assert.equal((await call('GET', '/api/tasks')).body.length, 2);
    assert.deepEqual((await call('GET', '/api/tasks?status=done')).body.map((t) => t.title), ['Beta']);
    assert.deepEqual((await call('GET', '/api/tasks?status=pending')).body.map((t) => t.title), ['Alpha']);
    assert.deepEqual((await call('GET', '/api/tasks?priority=alta')).body.map((t) => t.title), ['Alpha']);
    assert.equal((await call('GET', '/api/tasks?status=xyz')).status, 400);
  });

  it('CT-I13 GET /api/tasks/:id devolve a tarefa ou 404 se não existir', async () => {
    const created = await call('POST', '/api/tasks', { title: 'Buscar por id' });
    const ok = await call('GET', `/api/tasks/${created.body.id}`);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.title, 'Buscar por id');
    const missing = await call('GET', '/api/tasks/999');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.error, 'Tarefa não encontrada');
  });

  it('CT-I14 PATCH /api/tasks/:id conclui a tarefa; dados inválidos respondem 400', async () => {
    const created = await call('POST', '/api/tasks', { title: 'Concluir esta' });
    const done = await call('PATCH', `/api/tasks/${created.body.id}`, { done: true });
    assert.equal(done.status, 200);
    assert.equal(done.body.done, true);
    assert.ok(done.body.completedAt);
    const bad = await call('PATCH', `/api/tasks/${created.body.id}`, { done: 'sim' });
    assert.equal(bad.status, 400);
  });

  it('CT-I15 DELETE /api/tasks/:id responde 204 e a tarefa deixa de existir (404 depois)', async () => {
    const created = await call('POST', '/api/tasks', { title: 'Apagar esta' });
    const del = await call('DELETE', `/api/tasks/${created.body.id}`);
    assert.equal(del.status, 204);
    assert.equal((await call('GET', `/api/tasks/${created.body.id}`)).status, 404);
    assert.equal((await call('DELETE', `/api/tasks/${created.body.id}`)).status, 404);
  });

  it('CT-I16 GET /api/stats reflete criação, conclusão e exclusão', async () => {
    const a = await call('POST', '/api/tasks', { title: 'Primeira tarefa' });
    await call('POST', '/api/tasks', { title: 'Segunda tarefa' });
    await call('PATCH', `/api/tasks/${a.body.id}`, { done: true });
    assert.deepEqual((await call('GET', '/api/stats')).body, { total: 2, done: 1, pending: 1 });
    await call('DELETE', `/api/tasks/${a.body.id}`);
    assert.deepEqual((await call('GET', '/api/stats')).body, { total: 1, done: 0, pending: 1 });
  });

  it('CT-I17 rota inexistente responde 404 em JSON', async () => {
    const res = await call('GET', '/api/nada');
    assert.equal(res.status, 404);
    assert.equal(res.body.error, 'Rota não encontrada');
  });

  it('CT-I18 GET / entrega a página HTML do front-end', async () => {
    const res = await fetch(base + '/');
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/html/);
    assert.match(await res.text(), /<title>TaskFlow<\/title>/);
  });
});
