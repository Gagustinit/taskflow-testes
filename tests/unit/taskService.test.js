'use strict';

const { describe, it, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { TaskService } = require('../../src/taskService');
const { ValidationError, NotFoundError, ConflictError } = require('../../src/errors');

/**
 * Testes unitários do serviço: o repositório é um dublê (fake com mocks),
 * então só a regra de negócio é exercitada.
 */
function makeFakeRepository(initial = []) {
  const store = new Map(initial.map((t) => [t.id, { ...t }]));
  let nextId = initial.reduce((max, t) => Math.max(max, t.id), 0) + 1;
  return {
    save: mock.fn((task) => {
      const toStore = { ...task, id: task.id ?? nextId++ };
      store.set(toStore.id, toStore);
      return { ...toStore };
    }),
    findById: mock.fn((id) => (store.has(id) ? { ...store.get(id) } : null)),
    findAll: mock.fn(() => [...store.values()].map((t) => ({ ...t }))),
    delete: mock.fn((id) => store.delete(id)),
    clear: mock.fn(() => store.clear()),
  };
}

const FIXED_NOW = new Date('2026-11-30T15:00:00.000Z');
const clock = () => FIXED_NOW;

const task = (overrides = {}) => ({
  id: 1,
  title: 'Tarefa base',
  priority: 'media',
  dueDate: null,
  done: false,
  createdAt: FIXED_NOW.toISOString(),
  completedAt: null,
  ...overrides,
});

describe('TaskService.create', () => {
  let repo;
  let service;
  beforeEach(() => {
    repo = makeFakeRepository();
    service = new TaskService(repo, clock);
  });

  it('CT-U13 cria tarefa válida com done=false, prioridade padrão e data de criação', () => {
    const created = service.create({ title: '  Escrever relatório ' });
    assert.equal(created.title, 'Escrever relatório');
    assert.equal(created.priority, 'media');
    assert.equal(created.done, false);
    assert.equal(created.completedAt, null);
    assert.equal(created.createdAt, FIXED_NOW.toISOString());
    assert.equal(repo.save.mock.callCount(), 1);
  });

  it('CT-U14 acumula todos os erros de validação e não grava nada', () => {
    assert.throws(
      () => service.create({ title: 'a', priority: 'x', dueDate: '2026-02-30' }),
      (err) => {
        assert.ok(err instanceof ValidationError);
        assert.deepEqual(err.details.map((d) => d.field).sort(), ['dueDate', 'priority', 'title']);
        return true;
      },
    );
    assert.equal(repo.save.mock.callCount(), 0);
  });

  it('CT-U15 rejeita título duplicado entre tarefas pendentes (sem diferenciar maiúsculas)', () => {
    service.create({ title: 'Pagar conta' });
    assert.throws(() => service.create({ title: 'PAGAR CONTA' }), ConflictError);
  });

  it('CT-U16 permite repetir o título de uma tarefa já concluída', () => {
    const first = service.create({ title: 'Pagar conta' });
    service.update(first.id, { done: true });
    const second = service.create({ title: 'Pagar conta' });
    assert.notEqual(second.id, first.id);
  });
});

describe('TaskService.get / update / remove', () => {
  it('CT-U17 lança NotFoundError ao buscar, atualizar ou remover id inexistente', () => {
    const service = new TaskService(makeFakeRepository(), clock);
    assert.throws(() => service.get(99), NotFoundError);
    assert.throws(() => service.update(99, { done: true }), NotFoundError);
    assert.throws(() => service.remove(99), NotFoundError);
    assert.throws(() => service.get('abc'), NotFoundError);
  });

  it('CT-U18 concluir define completedAt e reabrir limpa completedAt', () => {
    const service = new TaskService(makeFakeRepository([task()]), clock);
    const done = service.update(1, { done: true });
    assert.equal(done.done, true);
    assert.equal(done.completedAt, FIXED_NOW.toISOString());
    const reopened = service.update(1, { done: false });
    assert.equal(reopened.done, false);
    assert.equal(reopened.completedAt, null);
  });

  it('CT-U19 atualização com dados inválidos lança ValidationError e não altera a tarefa', () => {
    const repo = makeFakeRepository([task()]);
    const service = new TaskService(repo, clock);
    assert.throws(() => service.update(1, { title: 'x' }), ValidationError);
    assert.throws(() => service.update(1, { done: 'sim' }), ValidationError);
    assert.equal(repo.save.mock.callCount(), 0);
    assert.equal(service.get(1).title, 'Tarefa base');
  });

  it('CT-U20 remove a tarefa chamando o repositório uma vez', () => {
    const repo = makeFakeRepository([task()]);
    const service = new TaskService(repo, clock);
    service.remove(1);
    assert.equal(repo.delete.mock.callCount(), 1);
    assert.deepEqual(repo.delete.mock.calls[0].arguments, [1]);
  });
});

describe('TaskService.list / stats', () => {
  const seed = [
    task({ id: 1, title: 'Alpha', priority: 'alta', done: false }),
    task({ id: 2, title: 'Beta', priority: 'baixa', done: true }),
    task({ id: 3, title: 'Gamma', priority: 'alta', done: true }),
  ];

  it('CT-U21 filtra por status e por prioridade, ordenando por id', () => {
    const service = new TaskService(makeFakeRepository(seed), clock);
    assert.deepEqual(service.list({ status: 'done' }).map((t) => t.id), [2, 3]);
    assert.deepEqual(service.list({ status: 'pending' }).map((t) => t.id), [1]);
    assert.deepEqual(service.list({ priority: 'alta' }).map((t) => t.id), [1, 3]);
    assert.deepEqual(service.list({ status: 'done', priority: 'alta' }).map((t) => t.id), [3]);
    assert.equal(service.list().length, 3);
  });

  it('CT-U22 filtro com status ou prioridade inválidos lança ValidationError', () => {
    const service = new TaskService(makeFakeRepository(seed), clock);
    assert.throws(() => service.list({ status: 'feito' }), ValidationError);
    assert.throws(() => service.list({ priority: 'urgente' }), ValidationError);
  });

  it('CT-U23 calcula estatísticas de total, pendentes e concluídas', () => {
    const service = new TaskService(makeFakeRepository(seed), clock);
    assert.deepEqual(service.stats(), { total: 3, done: 2, pending: 1 });
    assert.deepEqual(new TaskService(makeFakeRepository(), clock).stats(), {
      total: 0,
      done: 0,
      pending: 0,
    });
  });
});
