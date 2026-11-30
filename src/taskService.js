'use strict';

const {
  validateTitle,
  validatePriority,
  validateDueDate,
  validateStatus,
} = require('./validators');
const { ValidationError, NotFoundError, ConflictError } = require('./errors');

class TaskService {
  /**
   * @param repository objeto com save/findById/findAll/delete/clear
   * @param clock função que devolve a data atual (injetável para testes)
   */
  constructor(repository, clock = () => new Date()) {
    this.repository = repository;
    this.clock = clock;
  }

  create({ title, priority, dueDate } = {}) {
    const errors = [];
    const t = validateTitle(title);
    const p = validatePriority(priority);
    const d = validateDueDate(dueDate);
    if (t.error) errors.push({ field: 'title', message: t.error });
    if (p.error) errors.push({ field: 'priority', message: p.error });
    if (d.error) errors.push({ field: 'dueDate', message: d.error });
    if (errors.length > 0) throw new ValidationError(errors);

    this.#assertNoPendingDuplicate(t.value);

    return this.repository.save({
      title: t.value,
      priority: p.value,
      dueDate: d.value,
      done: false,
      createdAt: this.clock().toISOString(),
      completedAt: null,
    });
  }

  list({ status, priority } = {}) {
    const s = validateStatus(status);
    if (s.error) throw new ValidationError([{ field: 'status', message: s.error }]);
    if (priority !== undefined && priority !== null && priority !== '') {
      const p = validatePriority(priority);
      if (p.error) throw new ValidationError([{ field: 'priority', message: p.error }]);
    }

    return this.repository
      .findAll()
      .filter((task) => {
        if (s.value === 'pending' && task.done) return false;
        if (s.value === 'done' && !task.done) return false;
        if (priority && task.priority !== priority) return false;
        return true;
      })
      .sort((a, b) => a.id - b.id);
  }

  get(id) {
    const task = this.repository.findById(Number(id));
    if (!task) throw new NotFoundError('Tarefa não encontrada');
    return task;
  }

  update(id, changes = {}) {
    const task = this.get(id);
    const errors = [];
    const next = { ...task };

    if (changes.title !== undefined) {
      const t = validateTitle(changes.title);
      if (t.error) errors.push({ field: 'title', message: t.error });
      else next.title = t.value;
    }
    if (changes.priority !== undefined) {
      const p = validatePriority(changes.priority);
      if (p.error) errors.push({ field: 'priority', message: p.error });
      else next.priority = p.value;
    }
    if (changes.dueDate !== undefined) {
      const d = validateDueDate(changes.dueDate);
      if (d.error) errors.push({ field: 'dueDate', message: d.error });
      else next.dueDate = d.value;
    }
    if (changes.done !== undefined) {
      if (typeof changes.done !== 'boolean') {
        errors.push({ field: 'done', message: 'O campo done deve ser booleano' });
      } else {
        next.done = changes.done;
        next.completedAt = changes.done ? this.clock().toISOString() : null;
      }
    }
    if (errors.length > 0) throw new ValidationError(errors);

    if (!next.done && next.title.toLowerCase() !== task.title.toLowerCase()) {
      this.#assertNoPendingDuplicate(next.title, task.id);
    }

    return this.repository.save(next);
  }

  remove(id) {
    const task = this.get(id);
    this.repository.delete(task.id);
  }

  stats() {
    const all = this.repository.findAll();
    const done = all.filter((t) => t.done).length;
    return { total: all.length, done, pending: all.length - done };
  }

  reset() {
    this.repository.clear();
  }

  #assertNoPendingDuplicate(title, ignoreId = null) {
    const duplicate = this.repository
      .findAll()
      .some((t) => !t.done && t.id !== ignoreId && t.title.toLowerCase() === title.toLowerCase());
    if (duplicate) throw new ConflictError('Já existe uma tarefa pendente com esse título');
  }
}

module.exports = { TaskService };
