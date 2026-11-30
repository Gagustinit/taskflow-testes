'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  validateTitle,
  validatePriority,
  validateDueDate,
  validateStatus,
} = require('../../src/validators');

describe('validateTitle', () => {
  it('CT-U01 aceita título válido e remove espaços nas pontas', () => {
    assert.deepEqual(validateTitle('  Estudar testes  '), { value: 'Estudar testes' });
  });

  it('CT-U02 rejeita título vazio ou só com espaços', () => {
    assert.equal(validateTitle('').error, 'O título é obrigatório');
    assert.equal(validateTitle('     ').error, 'O título é obrigatório');
  });

  it('CT-U03 rejeita título com menos de 3 caracteres', () => {
    assert.match(validateTitle('ab').error, /mínimo 3/);
  });

  it('CT-U04 aceita 80 caracteres e rejeita 81 (valores-limite)', () => {
    assert.equal(validateTitle('a'.repeat(80)).value.length, 80);
    assert.match(validateTitle('a'.repeat(81)).error, /máximo 80/);
  });

  it('CT-U05 rejeita título que não é texto', () => {
    for (const bad of [undefined, null, 123, {}, []]) {
      assert.equal(validateTitle(bad).error, 'O título é obrigatório');
    }
  });
});

describe('validatePriority', () => {
  it('CT-U06 aceita baixa, media e alta', () => {
    for (const p of ['baixa', 'media', 'alta']) {
      assert.deepEqual(validatePriority(p), { value: p });
    }
  });

  it('CT-U07 rejeita prioridade fora da lista', () => {
    assert.match(validatePriority('urgente').error, /Prioridade inválida/);
    assert.match(validatePriority('ALTA').error, /Prioridade inválida/);
  });

  it('CT-U08 usa "media" quando a prioridade não é informada', () => {
    assert.deepEqual(validatePriority(undefined), { value: 'media' });
    assert.deepEqual(validatePriority(''), { value: 'media' });
  });
});

describe('validateDueDate', () => {
  it('CT-U09 aceita data válida no formato AAAA-MM-DD e aceita ausência', () => {
    assert.deepEqual(validateDueDate('2026-12-31'), { value: '2026-12-31' });
    assert.deepEqual(validateDueDate(undefined), { value: null });
  });

  it('CT-U10 rejeita data em formato inválido', () => {
    for (const bad of ['31/12/2026', '2026-1-1', 'amanhã', 20261231]) {
      assert.match(validateDueDate(bad).error, /Data inválida/);
    }
  });

  it('CT-U11 rejeita data que não existe no calendário', () => {
    assert.equal(validateDueDate('2026-02-30').error, 'Data inexistente');
    assert.equal(validateDueDate('2026-13-01').error, 'Data inexistente');
    assert.deepEqual(validateDueDate('2028-02-29'), { value: '2028-02-29' }); // ano bissexto
  });
});

describe('validateStatus', () => {
  it('CT-U12 aceita pending/done/ausente e rejeita outros valores', () => {
    assert.deepEqual(validateStatus('pending'), { value: 'pending' });
    assert.deepEqual(validateStatus('done'), { value: 'done' });
    assert.deepEqual(validateStatus(undefined), { value: null });
    assert.match(validateStatus('feito').error, /Status inválido/);
  });
});
