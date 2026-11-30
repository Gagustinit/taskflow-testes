'use strict';

const { test, expect } = require('@playwright/test');

/** Testes E2E: navegador real (Chromium) + servidor real + front-end real. */

async function addTask(page, { title, priority, due } = {}) {
  await page.getByTestId('title-input').fill(title);
  if (priority) await page.getByTestId('priority-select').selectOption(priority);
  if (due) await page.getByTestId('due-input').fill(due);
  await page.getByTestId('add-button').click();
}

test.beforeEach(async ({ page, request }) => {
  const reset = await request.post('/api/test/reset');
  expect(reset.status()).toBe(204);
  await page.goto('/');
});

test.describe('Interface TaskFlow (E2E)', () => {
  test('CT-E01 cria tarefa pelo formulário e ela aparece na lista com prioridade e prazo', async ({ page }) => {
    await addTask(page, { title: 'Estudar Playwright', priority: 'alta', due: '2026-12-15' });

    const item = page.getByTestId('task-item');
    await expect(item).toHaveCount(1);
    await expect(item.getByTestId('task-title')).toHaveText('Estudar Playwright');
    await expect(item.getByTestId('task-priority')).toHaveText('alta');
    await expect(item.getByTestId('task-due')).toHaveText('15/12/2026');
    await expect(page.getByTestId('title-input')).toHaveValue('');
    await expect(page.getByTestId('stat-total')).toHaveText('1');
  });

  test('CT-E02 título curto exibe mensagem de erro e não cria a tarefa', async ({ page }) => {
    await addTask(page, { title: 'ab' });

    await expect(page.getByTestId('form-error')).toContainText('mínimo 3 caracteres');
    await expect(page.getByTestId('task-item')).toHaveCount(0);
    await expect(page.getByTestId('empty-state')).toBeVisible();
  });

  test('CT-E03 título duplicado exibe mensagem de conflito', async ({ page }) => {
    await addTask(page, { title: 'Pagar internet' });
    await expect(page.getByTestId('task-item')).toHaveCount(1);

    await addTask(page, { title: 'pagar INTERNET' });
    await expect(page.getByTestId('form-error')).toContainText('Já existe uma tarefa pendente');
    await expect(page.getByTestId('task-item')).toHaveCount(1);
  });

  test('CT-E04 concluir tarefa atualiza o estilo e os contadores', async ({ page }) => {
    await addTask(page, { title: 'Primeira tarefa' });
    await addTask(page, { title: 'Segunda tarefa' });
    await expect(page.getByTestId('stat-pending')).toHaveText('2');

    await page.getByTestId('task-item').first().getByTestId('toggle').check();

    await expect(page.getByTestId('task-item').first()).toHaveClass(/done/);
    await expect(page.getByTestId('stat-pending')).toHaveText('1');
    await expect(page.getByTestId('stat-done')).toHaveText('1');
    await expect(page.getByTestId('stat-total')).toHaveText('2');
  });

  test('CT-E05 filtros mostram apenas pendentes, apenas concluídas ou todas', async ({ page }) => {
    await addTask(page, { title: 'Tarefa pendente' });
    await addTask(page, { title: 'Tarefa concluída' });
    await page.getByTestId('task-item').nth(1).getByTestId('toggle').check();

    await page.getByTestId('filter-pending').click();
    await expect(page.getByTestId('task-item')).toHaveCount(1);
    await expect(page.getByTestId('task-title')).toHaveText('Tarefa pendente');

    await page.getByTestId('filter-done').click();
    await expect(page.getByTestId('task-item')).toHaveCount(1);
    await expect(page.getByTestId('task-title')).toHaveText('Tarefa concluída');

    await page.getByTestId('filter-all').click();
    await expect(page.getByTestId('task-item')).toHaveCount(2);
  });

  test('CT-E06 excluir tarefa remove da lista e atualiza os contadores', async ({ page }) => {
    await addTask(page, { title: 'Tarefa para excluir' });
    await expect(page.getByTestId('task-item')).toHaveCount(1);

    await page.getByTestId('delete').click();

    await expect(page.getByTestId('task-item')).toHaveCount(0);
    await expect(page.getByTestId('empty-state')).toBeVisible();
    await expect(page.getByTestId('stat-total')).toHaveText('0');
  });

  test('CT-E07 as tarefas continuam na lista depois de recarregar a página', async ({ page }) => {
    await addTask(page, { title: 'Persistir no servidor' });
    await expect(page.getByTestId('task-item')).toHaveCount(1);

    await page.reload();

    await expect(page.getByTestId('task-item')).toHaveCount(1);
    await expect(page.getByTestId('task-title')).toHaveText('Persistir no servidor');
  });

  test('CT-E08 falha de comunicação com o servidor exibe aviso ao usuário', async ({ page }) => {
    await page.route('**/api/tasks**', (route) => route.abort());
    await page.reload();

    await expect(page.getByTestId('network-error')).toBeVisible();
  });

  test('CT-E09 fluxo completo: criar, concluir, filtrar, reabrir e excluir', async ({ page }) => {
    await addTask(page, { title: 'Fluxo completo', priority: 'baixa' });
    const item = page.getByTestId('task-item');
    await expect(item).toHaveCount(1);

    await item.getByTestId('toggle').check();
    await page.getByTestId('filter-done').click();
    await expect(item).toHaveCount(1);

    await item.getByTestId('toggle').uncheck();
    await expect(item).toHaveCount(0); // sumiu do filtro "concluídas"
    await page.getByTestId('filter-pending').click();
    await expect(item).toHaveCount(1);

    await item.getByTestId('delete').click();
    await expect(item).toHaveCount(0);
    await expect(page.getByTestId('stat-total')).toHaveText('0');
  });
});
