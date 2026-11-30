'use strict';

const PRIORITIES = ['baixa', 'media', 'alta'];
const STATUSES = ['pending', 'done'];

/** Cada validador devolve { value } em caso de sucesso ou { error } em caso de falha. */

function validateTitle(input) {
  if (typeof input !== 'string') return { error: 'O título é obrigatório' };
  const value = input.trim();
  if (value.length === 0) return { error: 'O título é obrigatório' };
  if (value.length < 3) return { error: 'O título deve ter no mínimo 3 caracteres' };
  if (value.length > 80) return { error: 'O título deve ter no máximo 80 caracteres' };
  return { value };
}

function validatePriority(input) {
  if (input === undefined || input === null || input === '') return { value: 'media' };
  if (!PRIORITIES.includes(input)) {
    return { error: 'Prioridade inválida (use baixa, media ou alta)' };
  }
  return { value: input };
}

function validateDueDate(input) {
  if (input === undefined || input === null || input === '') return { value: null };
  if (typeof input !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    return { error: 'Data inválida (use AAAA-MM-DD)' };
  }
  const [y, m, d] = input.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const exists =
    date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  if (!exists) return { error: 'Data inexistente' };
  return { value: input };
}

function validateStatus(input) {
  if (input === undefined || input === null || input === '') return { value: null };
  if (!STATUSES.includes(input)) return { error: 'Status inválido (use pending ou done)' };
  return { value: input };
}

module.exports = {
  PRIORITIES,
  STATUSES,
  validateTitle,
  validatePriority,
  validateDueDate,
  validateStatus,
};
