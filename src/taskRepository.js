'use strict';

/** Repositório em memória. Devolve sempre cópias para evitar mutação acidental. */
class InMemoryTaskRepository {
  constructor() {
    this.tasks = new Map();
    this.nextId = 1;
  }

  save(task) {
    const toStore = { ...task };
    if (!toStore.id) toStore.id = this.nextId++;
    this.tasks.set(toStore.id, toStore);
    return { ...toStore };
  }

  findById(id) {
    const task = this.tasks.get(id);
    return task ? { ...task } : null;
  }

  findAll() {
    return [...this.tasks.values()].map((t) => ({ ...t }));
  }

  delete(id) {
    return this.tasks.delete(id);
  }

  clear() {
    this.tasks.clear();
    this.nextId = 1;
  }
}

module.exports = { InMemoryTaskRepository };
