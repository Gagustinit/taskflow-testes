'use strict';

const { test, expect } = require('@playwright/test');

/** Testes de API com Playwright: requisições HTTP reais contra o servidor em execução. */

test.beforeEach(async ({ request }) => {
  const reset = await request.post('/api/test/reset');
  expect(reset.status()).toBe(204);
});

test.describe('API TaskFlow (Playwright)', () => {
  test('CT-A01 GET /api/health confirma que o servidor está de pé', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.ok()).toBeTruthy();
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  test('CT-A02 ciclo completo: criar, ler, atualizar e remover uma tarefa', async ({ request }) => {
    const created = await request.post('/api/tasks', {
      data: { title: 'Ciclo de vida', priority: 'alta', dueDate: '2026-12-20' },
    });
    expect(created.status()).toBe(201);
    const task = await created.json();
    expect(task).toMatchObject({ title: 'Ciclo de vida', priority: 'alta', done: false });

    const read = await request.get(`/api/tasks/${task.id}`);
    expect(read.status()).toBe(200);
    expect((await read.json()).dueDate).toBe('2026-12-20');

    const updated = await request.patch(`/api/tasks/${task.id}`, { data: { done: true } });
    expect(updated.status()).toBe(200);
    expect((await updated.json()).done).toBe(true);

    const removed = await request.delete(`/api/tasks/${task.id}`);
    expect(removed.status()).toBe(204);
    expect((await request.get(`/api/tasks/${task.id}`)).status()).toBe(404);
  });

  test('CT-A03 dados inválidos retornam 400 com a estrutura de erro esperada', async ({ request }) => {
    const res = await request.post('/api/tasks', {
      data: { title: 'a', priority: 'urgente', dueDate: '2026-02-30' },
    });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('Dados inválidos');
    expect(body.details.map((d) => d.field).sort()).toEqual(['dueDate', 'priority', 'title']);
  });

  test('CT-A04 título duplicado entre pendentes retorna 409', async ({ request }) => {
    await request.post('/api/tasks', { data: { title: 'Mesma tarefa' } });
    const res = await request.post('/api/tasks', { data: { title: 'MESMA TAREFA' } });
    expect(res.status()).toBe(409);
  });

  test('CT-A05 id inexistente retorna 404 em GET, PATCH e DELETE', async ({ request }) => {
    expect((await request.get('/api/tasks/12345')).status()).toBe(404);
    expect((await request.patch('/api/tasks/12345', { data: { done: true } })).status()).toBe(404);
    expect((await request.delete('/api/tasks/12345')).status()).toBe(404);
  });

  test('CT-A06 filtros por status e prioridade retornam apenas os itens esperados', async ({ request }) => {
    await request.post('/api/tasks', { data: { title: 'Alta pendente', priority: 'alta' } });
    const b = await (await request.post('/api/tasks', { data: { title: 'Baixa concluída', priority: 'baixa' } })).json();
    await request.patch(`/api/tasks/${b.id}`, { data: { done: true } });

    const done = await (await request.get('/api/tasks?status=done')).json();
    expect(done.map((t) => t.title)).toEqual(['Baixa concluída']);
    const alta = await (await request.get('/api/tasks?priority=alta')).json();
    expect(alta.map((t) => t.title)).toEqual(['Alta pendente']);
    expect((await request.get('/api/tasks?status=invalido')).status()).toBe(400);
  });

  test('CT-A07 /api/stats permanece consistente com a listagem', async ({ request }) => {
    for (const title of ['Uma tarefa', 'Duas tarefas', 'Três tarefas']) {
      await request.post('/api/tasks', { data: { title } });
    }
    await request.patch('/api/tasks/1', { data: { done: true } });
    await request.delete('/api/tasks/2');

    const stats = await (await request.get('/api/stats')).json();
    const list = await (await request.get('/api/tasks')).json();
    expect(stats).toEqual({ total: 2, done: 1, pending: 1 });
    expect(list).toHaveLength(stats.total);
  });

  test('CT-A08 corpo JSON malformado retorna 400 sem derrubar o servidor', async ({ request }) => {
    const bad = await request.post('/api/tasks', {
      headers: { 'Content-Type': 'application/json' },
      data: '{isto não é json',
    });
    expect(bad.status()).toBe(400);
    expect((await request.get('/api/health')).ok()).toBeTruthy();
  });
});
