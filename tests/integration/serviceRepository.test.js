'use strict';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { TaskService } = require('../../src/taskService');
const { InMemoryTaskRepository } = require('../../src/taskRepository');
const { ConflictError, NotFoundError } = require('../../src/errors');

/** Integração: TaskService + InMemoryTaskRepository reais (sem dublês). */
describe('Integração serviço + repositório', () => {
  let service;
  beforeEach(() => {
    service = new TaskService(new InMemoryTaskRepository());
  });

  it('CT-I01 tarefa criada pelo serviço é recuperada do repositório com os mesmos dados', () => {
    const created = service.create({ title: 'Revisar PR', priority: 'alta', dueDate: '2026-12-10' });
    const found = service.get(created.id);
    assert.deepEqual(found, created);
    assert.equal(found.priority, 'alta');
    assert.equal(found.dueDate, '2026-12-10');
  });

  it('CT-I02 gera ids únicos e crescentes, sem reaproveitar ids removidos', () => {
    const a = service.create({ title: 'Primeira' });
    const b = service.create({ title: 'Segunda' });
    service.remove(b.id);
    const c = service.create({ title: 'Terceira' });
    assert.deepEqual([a.id, b.id, c.id], [1, 2, 3]);
  });

  it('CT-I03 após remover, a tarefa some da listagem e das estatísticas', () => {
    const a = service.create({ title: 'Primeira' });
    service.create({ title: 'Segunda' });
    service.remove(a.id);
    assert.throws(() => service.get(a.id), NotFoundError);
    assert.equal(service.list().length, 1);
    assert.deepEqual(service.stats(), { total: 1, done: 0, pending: 1 });
  });

  it('CT-I04 filtros e estatísticas permanecem consistentes após concluir e reabrir tarefas', () => {
    const a = service.create({ title: 'Primeira', priority: 'alta' });
    const b = service.create({ title: 'Segunda', priority: 'alta' });
    service.update(a.id, { done: true });
    assert.deepEqual(service.list({ status: 'done' }).map((t) => t.id), [a.id]);
    assert.deepEqual(service.list({ status: 'pending' }).map((t) => t.id), [b.id]);
    assert.deepEqual(service.stats(), { total: 2, done: 1, pending: 1 });
    service.update(a.id, { done: false });
    assert.deepEqual(service.stats(), { total: 2, done: 0, pending: 2 });
  });

  it('CT-I05 regra de duplicidade considera o estado real armazenado ao renomear tarefa', () => {
    service.create({ title: 'Comprar pão' });
    const b = service.create({ title: 'Comprar leite' });
    assert.throws(() => service.update(b.id, { title: 'comprar PÃO' }), ConflictError);
    const renamed = service.update(b.id, { title: 'Comprar café' });
    assert.equal(renamed.title, 'Comprar café');
  });

  it('CT-I06 o repositório devolve cópias: alterar o retorno não muda o estado armazenado', () => {
    const created = service.create({ title: 'Imutável?' });
    created.title = 'Alterado por fora';
    assert.equal(service.get(created.id).title, 'Imutável?');
  });
});
