# TaskFlow – Pirâmide de Testes

Gerenciador de tarefas (API REST em Node.js sem dependências + front-end em HTML/JS) criado para demonstrar uma estratégia completa de testes: unitários, integração, API, E2E e manuais, com pipeline de CI.

![CI](https://github.com/Gagustinit/taskflow-testes/actions/workflows/ci.yml/badge.svg)

## Pirâmide

| Nível | Casos | Ferramenta | Execução |
|---|---|---|---|
| Unitário | 23 | `node:test` + mocks | Automatizada |
| Integração | 18 | `node:test` + servidor HTTP real | Automatizada |
| API | 8 | Playwright (`request`) | Automatizada |
| E2E | 9 | Playwright (Chromium) | Automatizada |
| Manual | 9 | Navegador + roteiro | **Manual** |

Documentação: [`docs/casos-de-teste.md`](docs/casos-de-teste.md) · Relatório: [`docs/Relatorio-Final-de-Testes.pdf`](docs/Relatorio-Final-de-Testes.pdf)

## Como rodar

```bash
npm install
npm start                     # http://localhost:3000

npm test                      # unitários + integração
npm run test:coverage         # idem, com cobertura e JUnit em reports/
npx playwright install chromium
npm run test:e2e              # API + E2E com Playwright
```

## Testes manuais

Siga os roteiros `CT-M01..M09` em `docs/casos-de-teste.md`, preencha `docs/execucao-manual.json` (status PASSOU/FALHOU, executor, data, resultado obtido) e gere o relatório:

```bash
npm run test:coverage > reports/node-tests.txt && npm run test:e2e
npm run report                # reports/Relatorio-Final-de-Testes.pdf
```

(O gerador usa Python 3 + `reportlab`.)

## CI

`.github/workflows/ci.yml`: a cada push/PR na `main`, o job 1 roda unitários e integração com cobertura; o job 2 (depende do 1) instala o Chromium e roda API + E2E, publicando o relatório do Playwright como artefato.

## API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/tasks?status=&priority=` | Lista/filtra |
| POST | `/api/tasks` | Cria (`title`, `priority`, `dueDate`) |
| GET/PATCH/DELETE | `/api/tasks/:id` | Lê, atualiza (`done`, ...), remove |
| GET | `/api/stats` | Total, pendentes e concluídas |

Regras: título 3–80 caracteres; prioridade `baixa|media|alta`; prazo `AAAA-MM-DD` válido; sem título duplicado entre tarefas pendentes (409).
