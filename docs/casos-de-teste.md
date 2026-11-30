# Casos de teste – TaskFlow

Gerado automaticamente a partir de `docs/casos-de-teste.json` (`npm run report`).

Legenda de execução: **Automatizada** = roda no CI a cada push; **Manual** = roteiro executado por uma pessoa.

## Unitário (Node test runner) – 23 casos

### CT-U01 – Aceitar título válido e remover espaços nas pontas

- **Módulo:** Validação de título
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/unit/validators.test.js`)
- **Pré-condições:** Nenhuma
- **Passos:**
  1. Chamar validateTitle('  Estudar testes  ')
- **Resultado esperado:** Retorna { value: 'Estudar testes' }

### CT-U02 – Rejeitar título vazio ou só com espaços

- **Módulo:** Validação de título
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/unit/validators.test.js`)
- **Pré-condições:** Nenhuma
- **Passos:**
  1. Chamar validateTitle('') e validateTitle('     ')
- **Resultado esperado:** Retorna erro 'O título é obrigatório' nos dois casos

### CT-U03 – Rejeitar título com menos de 3 caracteres

- **Módulo:** Validação de título
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/unit/validators.test.js`)
- **Pré-condições:** Nenhuma
- **Passos:**
  1. Chamar validateTitle('ab')
- **Resultado esperado:** Retorna erro informando o mínimo de 3 caracteres

### CT-U04 – Valores-limite: 80 caracteres aceito, 81 rejeitado

- **Módulo:** Validação de título
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/unit/validators.test.js`)
- **Pré-condições:** Nenhuma
- **Passos:**
  1. Chamar validateTitle com 80 caracteres
  2. Chamar validateTitle com 81 caracteres
- **Resultado esperado:** 80 é aceito; 81 retorna erro de máximo de 80 caracteres

### CT-U05 – Rejeitar título que não é texto

- **Módulo:** Validação de título
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/unit/validators.test.js`)
- **Pré-condições:** Nenhuma
- **Passos:**
  1. Chamar validateTitle com undefined, null, 123, {} e []
- **Resultado esperado:** Todos retornam erro 'O título é obrigatório'

### CT-U06 – Aceitar baixa, media e alta

- **Módulo:** Validação de prioridade
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/unit/validators.test.js`)
- **Pré-condições:** Nenhuma
- **Passos:**
  1. Chamar validatePriority para cada valor válido
- **Resultado esperado:** Retorna o próprio valor informado

### CT-U07 – Rejeitar prioridade fora da lista

- **Módulo:** Validação de prioridade
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/unit/validators.test.js`)
- **Pré-condições:** Nenhuma
- **Passos:**
  1. Chamar validatePriority('urgente') e validatePriority('ALTA')
- **Resultado esperado:** Retorna erro 'Prioridade inválida'

### CT-U08 – Usar 'media' quando a prioridade não é informada

- **Módulo:** Validação de prioridade
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/unit/validators.test.js`)
- **Pré-condições:** Nenhuma
- **Passos:**
  1. Chamar validatePriority(undefined) e validatePriority('')
- **Resultado esperado:** Retorna { value: 'media' }

### CT-U09 – Aceitar data válida (AAAA-MM-DD) e aceitar ausência de data

- **Módulo:** Validação de prazo
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/unit/validators.test.js`)
- **Pré-condições:** Nenhuma
- **Passos:**
  1. Chamar validateDueDate('2026-12-31')
  2. Chamar validateDueDate(undefined)
- **Resultado esperado:** Retorna a data informada; sem data retorna null

### CT-U10 – Rejeitar data em formato inválido

- **Módulo:** Validação de prazo
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/unit/validators.test.js`)
- **Pré-condições:** Nenhuma
- **Passos:**
  1. Chamar validateDueDate com '31/12/2026', '2026-1-1', 'amanhã' e 20261231
- **Resultado esperado:** Retorna erro 'Data inválida'

### CT-U11 – Rejeitar datas inexistentes e aceitar 29/02 de ano bissexto

- **Módulo:** Validação de prazo
- **Prioridade:** Baixa
- **Execução:** Automatizada (`tests/unit/validators.test.js`)
- **Pré-condições:** Nenhuma
- **Passos:**
  1. Chamar validateDueDate com '2026-02-30' e '2026-13-01'
  2. Chamar validateDueDate('2028-02-29')
- **Resultado esperado:** Datas inexistentes retornam 'Data inexistente'; 2028-02-29 é aceita

### CT-U12 – Aceitar pending/done/ausente e rejeitar outros valores

- **Módulo:** Validação de status
- **Prioridade:** Baixa
- **Execução:** Automatizada (`tests/unit/validators.test.js`)
- **Pré-condições:** Nenhuma
- **Passos:**
  1. Chamar validateStatus com 'pending', 'done', undefined e 'feito'
- **Resultado esperado:** Os três primeiros são aceitos; 'feito' retorna 'Status inválido'

### CT-U13 – Criar tarefa válida com done=false, prioridade padrão e data de criação

- **Módulo:** Serviço - criar
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/unit/taskService.test.js`)
- **Pré-condições:** Serviço com repositório falso (mock) e relógio fixo
- **Passos:**
  1. Chamar service.create({ title: '  Escrever relatório ' })
- **Resultado esperado:** Título aparado, prioridade 'media', done=false, completedAt=null, createdAt do relógio; repositório.save chamado 1 vez

### CT-U14 – Acumular todos os erros de validação sem gravar nada

- **Módulo:** Serviço - criar
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/unit/taskService.test.js`)
- **Pré-condições:** Serviço com repositório falso (mock)
- **Passos:**
  1. Chamar service.create com título, prioridade e data inválidos ao mesmo tempo
- **Resultado esperado:** Lança ValidationError com 3 detalhes (title, priority, dueDate); save nunca é chamado

### CT-U15 – Rejeitar título duplicado entre pendentes (sem diferenciar maiúsculas)

- **Módulo:** Serviço - criar
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/unit/taskService.test.js`)
- **Pré-condições:** Existe a tarefa pendente 'Pagar conta'
- **Passos:**
  1. Chamar service.create({ title: 'PAGAR CONTA' })
- **Resultado esperado:** Lança ConflictError

### CT-U16 – Permitir repetir o título de uma tarefa já concluída

- **Módulo:** Serviço - criar
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/unit/taskService.test.js`)
- **Pré-condições:** Existe a tarefa 'Pagar conta' concluída
- **Passos:**
  1. Criar 'Pagar conta', concluir, criar 'Pagar conta' novamente
- **Resultado esperado:** Segunda tarefa é criada com id diferente

### CT-U17 – Lançar NotFoundError para id inexistente

- **Módulo:** Serviço - buscar/atualizar/remover
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/unit/taskService.test.js`)
- **Pré-condições:** Repositório vazio
- **Passos:**
  1. Chamar get(99), update(99, ...), remove(99) e get('abc')
- **Resultado esperado:** Todas as chamadas lançam NotFoundError

### CT-U18 – Concluir define completedAt e reabrir limpa completedAt

- **Módulo:** Serviço - atualizar
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/unit/taskService.test.js`)
- **Pré-condições:** Existe uma tarefa pendente
- **Passos:**
  1. update(1, { done: true })
  2. update(1, { done: false })
- **Resultado esperado:** Ao concluir: done=true e completedAt do relógio; ao reabrir: done=false e completedAt=null

### CT-U19 – Atualização inválida lança ValidationError e não altera a tarefa

- **Módulo:** Serviço - atualizar
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/unit/taskService.test.js`)
- **Pré-condições:** Existe uma tarefa; repositório com mock
- **Passos:**
  1. update(1, { title: 'x' })
  2. update(1, { done: 'sim' })
- **Resultado esperado:** Ambas lançam ValidationError; save não é chamado; título original preservado

### CT-U20 – Remover tarefa chamando o repositório uma vez

- **Módulo:** Serviço - remover
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/unit/taskService.test.js`)
- **Pré-condições:** Existe uma tarefa; repositório com mock
- **Passos:**
  1. Chamar service.remove(1)
- **Resultado esperado:** repository.delete chamado 1 vez com o argumento 1

### CT-U21 – Filtrar por status e prioridade, ordenando por id

- **Módulo:** Serviço - listar
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/unit/taskService.test.js`)
- **Pré-condições:** 3 tarefas pré-carregadas (1 pendente, 2 concluídas)
- **Passos:**
  1. list({status:'done'}), list({status:'pending'}), list({priority:'alta'}), combinação e list()
- **Resultado esperado:** Cada filtro devolve apenas os ids esperados, em ordem crescente

### CT-U22 – Filtros inválidos lançam ValidationError

- **Módulo:** Serviço - listar
- **Prioridade:** Baixa
- **Execução:** Automatizada (`tests/unit/taskService.test.js`)
- **Pré-condições:** 3 tarefas pré-carregadas
- **Passos:**
  1. list({status:'feito'}) e list({priority:'urgente'})
- **Resultado esperado:** Ambas lançam ValidationError

### CT-U23 – Calcular total, pendentes e concluídas (inclusive com lista vazia)

- **Módulo:** Serviço - estatísticas
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/unit/taskService.test.js`)
- **Pré-condições:** 3 tarefas pré-carregadas; e repositório vazio
- **Passos:**
  1. Chamar stats() nos dois cenários
- **Resultado esperado:** {total:3, done:2, pending:1} e {total:0, done:0, pending:0}

## Integração (Node test runner) – 18 casos

### CT-I01 – Tarefa criada é recuperada do repositório com os mesmos dados

- **Módulo:** Serviço + repositório
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/integration/serviceRepository.test.js`)
- **Pré-condições:** Serviço e repositório reais (em memória)
- **Passos:**
  1. create({ title:'Revisar PR', priority:'alta', dueDate:'2026-12-10' })
  2. get(id)
- **Resultado esperado:** Tarefa lida é idêntica à criada, com prioridade e prazo preservados

### CT-I02 – Ids únicos e crescentes, sem reaproveitar ids removidos

- **Módulo:** Serviço + repositório
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/integration/serviceRepository.test.js`)
- **Pré-condições:** Serviço e repositório reais
- **Passos:**
  1. Criar A e B, remover B, criar C
- **Resultado esperado:** Ids 1, 2 e 3

### CT-I03 – Tarefa removida some da listagem e das estatísticas

- **Módulo:** Serviço + repositório
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/integration/serviceRepository.test.js`)
- **Pré-condições:** Duas tarefas criadas
- **Passos:**
  1. Remover a primeira
  2. Consultar get, list e stats
- **Resultado esperado:** get lança NotFound; list tem 1 item; stats = {total:1, done:0, pending:1}

### CT-I04 – Filtros e estatísticas consistentes ao concluir e reabrir

- **Módulo:** Serviço + repositório
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/integration/serviceRepository.test.js`)
- **Pré-condições:** Duas tarefas pendentes
- **Passos:**
  1. Concluir A; consultar filtros e stats
  2. Reabrir A; consultar stats
- **Resultado esperado:** Filtros refletem o estado real; stats passa de 1 concluída para 0

### CT-I05 – Regra de duplicidade ao renomear considera o estado armazenado

- **Módulo:** Serviço + repositório
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/integration/serviceRepository.test.js`)
- **Pré-condições:** Tarefas 'Comprar pão' e 'Comprar leite'
- **Passos:**
  1. Renomear 'Comprar leite' para 'comprar PÃO'
  2. Renomear para 'Comprar café'
- **Resultado esperado:** Primeira renomeação lança ConflictError; segunda é aceita

### CT-I06 – Repositório devolve cópias (alterar o retorno não muda o estado)

- **Módulo:** Serviço + repositório
- **Prioridade:** Baixa
- **Execução:** Automatizada (`tests/integration/serviceRepository.test.js`)
- **Pré-condições:** Uma tarefa criada
- **Passos:**
  1. Alterar o título do objeto retornado
  2. Buscar a tarefa de novo
- **Resultado esperado:** Título armazenado permanece o original

### CT-I07 – GET /api/health responde 200 com status ok

- **Módulo:** API HTTP
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/integration/api.test.js`)
- **Pré-condições:** Servidor HTTP em porta efêmera
- **Passos:**
  1. GET /api/health
- **Resultado esperado:** 200 e corpo { status: 'ok' }

### CT-I08 – POST /api/tasks válido responde 201 com a tarefa criada

- **Módulo:** API HTTP
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/integration/api.test.js`)
- **Pré-condições:** Servidor sem tarefas
- **Passos:**
  1. POST /api/tasks { title:'Estudar Jest', priority:'alta' }
- **Resultado esperado:** 201, Content-Type JSON, id=1, done=false

### CT-I09 – POST /api/tasks com título curto responde 400 com detalhes por campo

- **Módulo:** API HTTP
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/integration/api.test.js`)
- **Pré-condições:** Servidor sem tarefas
- **Passos:**
  1. POST /api/tasks { title:'ab' }
- **Resultado esperado:** 400, error='Dados inválidos', details[0].field='title'

### CT-I10 – POST /api/tasks com título duplicado pendente responde 409

- **Módulo:** API HTTP
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/integration/api.test.js`)
- **Pré-condições:** Tarefa 'Tarefa repetida' existente
- **Passos:**
  1. POST /api/tasks { title:'tarefa REPETIDA' }
- **Resultado esperado:** 409 com mensagem de duplicidade

### CT-I11 – POST /api/tasks com JSON malformado responde 400

- **Módulo:** API HTTP
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/integration/api.test.js`)
- **Pré-condições:** Servidor ativo
- **Passos:**
  1. POST /api/tasks com corpo '{titulo: sem aspas'
- **Resultado esperado:** 400 com mensagem 'JSON inválido'

### CT-I12 – GET /api/tasks lista tudo e aplica filtros; filtro inválido responde 400

- **Módulo:** API HTTP
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/integration/api.test.js`)
- **Pré-condições:** Duas tarefas, uma concluída
- **Passos:**
  1. GET /api/tasks
  2. GET ?status=done, ?status=pending, ?priority=alta, ?status=xyz
- **Resultado esperado:** Listas filtradas corretas; status inválido retorna 400

### CT-I13 – GET /api/tasks/:id devolve a tarefa ou 404

- **Módulo:** API HTTP
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/integration/api.test.js`)
- **Pré-condições:** Uma tarefa criada
- **Passos:**
  1. GET /api/tasks/{id}
  2. GET /api/tasks/999
- **Resultado esperado:** 200 com a tarefa; 404 'Tarefa não encontrada'

### CT-I14 – PATCH /api/tasks/:id conclui a tarefa; dados inválidos respondem 400

- **Módulo:** API HTTP
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/integration/api.test.js`)
- **Pré-condições:** Uma tarefa pendente
- **Passos:**
  1. PATCH { done:true }
  2. PATCH { done:'sim' }
- **Resultado esperado:** 200 com done=true e completedAt; segundo pedido retorna 400

### CT-I15 – DELETE /api/tasks/:id responde 204 e a tarefa deixa de existir

- **Módulo:** API HTTP
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/integration/api.test.js`)
- **Pré-condições:** Uma tarefa criada
- **Passos:**
  1. DELETE /api/tasks/{id}
  2. GET e DELETE do mesmo id
- **Resultado esperado:** 204; depois GET e DELETE retornam 404

### CT-I16 – GET /api/stats reflete criação, conclusão e exclusão

- **Módulo:** API HTTP
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/integration/api.test.js`)
- **Pré-condições:** Duas tarefas criadas
- **Passos:**
  1. Concluir uma, consultar stats
  2. Excluir a concluída, consultar stats
- **Resultado esperado:** {2,1,1} e depois {1,0,1} (total, concluídas, pendentes)

### CT-I17 – Rota inexistente responde 404 em JSON

- **Módulo:** API HTTP
- **Prioridade:** Baixa
- **Execução:** Automatizada (`tests/integration/api.test.js`)
- **Pré-condições:** Servidor ativo
- **Passos:**
  1. GET /api/nada
- **Resultado esperado:** 404 com error='Rota não encontrada'

### CT-I18 – GET / entrega a página HTML do front-end

- **Módulo:** API HTTP
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/integration/api.test.js`)
- **Pré-condições:** Servidor ativo
- **Passos:**
  1. GET /
- **Resultado esperado:** 200, Content-Type text/html e <title>TaskFlow</title>

## API (Playwright) – 8 casos

### CT-A01 – Health check confirma que o servidor está de pé

- **Módulo:** API (Playwright)
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/e2e/api.spec.js`)
- **Pré-condições:** Servidor iniciado pelo Playwright (porta 3100)
- **Passos:**
  1. GET /api/health
- **Resultado esperado:** 2xx e corpo { status: 'ok' }

### CT-A02 – Ciclo completo: criar, ler, atualizar e remover

- **Módulo:** API (Playwright)
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/e2e/api.spec.js`)
- **Pré-condições:** Estado resetado
- **Passos:**
  1. POST /api/tasks
  2. GET /api/tasks/{id}
  3. PATCH done=true
  4. DELETE
  5. GET novamente
- **Resultado esperado:** 201, 200, 200 (done=true), 204, 404

### CT-A03 – Dados inválidos retornam 400 com a estrutura de erro esperada

- **Módulo:** API (Playwright)
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/e2e/api.spec.js`)
- **Pré-condições:** Estado resetado
- **Passos:**
  1. POST com título, prioridade e data inválidos
- **Resultado esperado:** 400; details com os campos dueDate, priority e title

### CT-A04 – Título duplicado entre pendentes retorna 409

- **Módulo:** API (Playwright)
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/e2e/api.spec.js`)
- **Pré-condições:** Estado resetado
- **Passos:**
  1. POST 'Mesma tarefa'
  2. POST 'MESMA TAREFA'
- **Resultado esperado:** Segundo pedido retorna 409

### CT-A05 – Id inexistente retorna 404 em GET, PATCH e DELETE

- **Módulo:** API (Playwright)
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/e2e/api.spec.js`)
- **Pré-condições:** Estado resetado
- **Passos:**
  1. GET, PATCH e DELETE em /api/tasks/12345
- **Resultado esperado:** 404 nas três chamadas

### CT-A06 – Filtros por status e prioridade retornam apenas itens esperados

- **Módulo:** API (Playwright)
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/e2e/api.spec.js`)
- **Pré-condições:** Uma tarefa alta pendente e uma baixa concluída
- **Passos:**
  1. GET ?status=done
  2. GET ?priority=alta
  3. GET ?status=invalido
- **Resultado esperado:** Listas filtradas corretas; status inválido retorna 400

### CT-A07 – /api/stats permanece consistente com a listagem

- **Módulo:** API (Playwright)
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/e2e/api.spec.js`)
- **Pré-condições:** Três tarefas; uma concluída; uma removida
- **Passos:**
  1. GET /api/stats e GET /api/tasks
- **Resultado esperado:** stats = {total:2, done:1, pending:1} e lista com 2 itens

### CT-A08 – JSON malformado retorna 400 sem derrubar o servidor

- **Módulo:** API (Playwright)
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/e2e/api.spec.js`)
- **Pré-condições:** Servidor ativo
- **Passos:**
  1. POST com corpo inválido
  2. GET /api/health em seguida
- **Resultado esperado:** 400 e o health check continua respondendo

## E2E (Playwright) – 9 casos

### CT-E01 – Criar tarefa pelo formulário e vê-la na lista com prioridade e prazo

- **Módulo:** Interface - criar tarefa
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/e2e/ui.spec.js`)
- **Pré-condições:** Aplicação aberta e sem tarefas
- **Passos:**
  1. Preencher título 'Estudar Playwright'
  2. Selecionar prioridade Alta e prazo 15/12/2026
  3. Clicar em Adicionar tarefa
- **Resultado esperado:** Item aparece com título, prioridade 'alta' e prazo 15/12/2026; campo de título limpo; total = 1

### CT-E02 – Título curto exibe mensagem de erro e não cria a tarefa

- **Módulo:** Interface - validação
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/e2e/ui.spec.js`)
- **Pré-condições:** Aplicação aberta e sem tarefas
- **Passos:**
  1. Digitar 'ab' no título
  2. Clicar em Adicionar tarefa
- **Resultado esperado:** Mensagem de mínimo de 3 caracteres; lista continua vazia

### CT-E03 – Título duplicado exibe mensagem de conflito

- **Módulo:** Interface - validação
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/e2e/ui.spec.js`)
- **Pré-condições:** Tarefa 'Pagar internet' já criada
- **Passos:**
  1. Digitar 'pagar INTERNET'
  2. Clicar em Adicionar tarefa
- **Resultado esperado:** Mensagem 'Já existe uma tarefa pendente'; continua só 1 item

### CT-E04 – Concluir tarefa atualiza o estilo e os contadores

- **Módulo:** Interface - concluir
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/e2e/ui.spec.js`)
- **Pré-condições:** Duas tarefas pendentes
- **Passos:**
  1. Marcar a checkbox da primeira tarefa
- **Resultado esperado:** Primeira tarefa riscada; pendentes=1, concluídas=1, total=2

### CT-E05 – Filtros mostram apenas pendentes, apenas concluídas ou todas

- **Módulo:** Interface - filtros
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/e2e/ui.spec.js`)
- **Pré-condições:** Uma tarefa pendente e uma concluída
- **Passos:**
  1. Clicar em Pendentes, Concluídas e Todas
- **Resultado esperado:** Lista exibe 1, 1 e 2 itens, com os títulos corretos

### CT-E06 – Excluir tarefa remove da lista e atualiza os contadores

- **Módulo:** Interface - excluir
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/e2e/ui.spec.js`)
- **Pré-condições:** Uma tarefa criada
- **Passos:**
  1. Clicar em Excluir
- **Resultado esperado:** Lista vazia, mensagem 'Nenhuma tarefa encontrada' e total = 0

### CT-E07 – Tarefas continuam na lista depois de recarregar a página

- **Módulo:** Interface - persistência
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/e2e/ui.spec.js`)
- **Pré-condições:** Uma tarefa criada
- **Passos:**
  1. Recarregar a página (F5)
- **Resultado esperado:** A tarefa continua visível

### CT-E08 – Falha de comunicação com o servidor exibe aviso ao usuário

- **Módulo:** Interface - resiliência
- **Prioridade:** Média
- **Execução:** Automatizada (`tests/e2e/ui.spec.js`)
- **Pré-condições:** Chamadas a /api/tasks bloqueadas (simulação de rede)
- **Passos:**
  1. Recarregar a página com a API indisponível
- **Resultado esperado:** Aviso 'Não foi possível comunicar com o servidor' é exibido

### CT-E09 – Fluxo completo: criar, concluir, filtrar, reabrir e excluir

- **Módulo:** Interface - fluxo completo
- **Prioridade:** Alta
- **Execução:** Automatizada (`tests/e2e/ui.spec.js`)
- **Pré-condições:** Aplicação aberta e sem tarefas
- **Passos:**
  1. Criar tarefa
  2. Concluir e filtrar por Concluídas
  3. Reabrir (some do filtro)
  4. Filtrar por Pendentes e excluir
- **Resultado esperado:** Cada etapa reflete o estado esperado; ao final total = 0

## Manual (execução humana) – 9 casos

### CT-M01 – Criar tarefa completa (título, prioridade Alta e prazo)

- **Módulo:** Interface - criar tarefa
- **Prioridade:** Alta
- **Execução:** Manual
- **Pré-condições:** npm start em execução; abrir http://localhost:3000 no Chrome
- **Passos:**
  1. Digitar 'Entregar atividade final' no título
  2. Escolher prioridade Alta e um prazo futuro
  3. Clicar em Adicionar tarefa
- **Resultado esperado:** Tarefa aparece na lista com selo vermelho 'alta' e o prazo em dd/mm/aaaa; campos voltam ao estado inicial; contador Total sobe para 1
- **Relacionado a:** CT-E01

### CT-M02 – Mensagens de erro: título vazio, curto e duplicado

- **Módulo:** Interface - validação
- **Prioridade:** Alta
- **Execução:** Manual
- **Pré-condições:** Aplicação aberta; já existe a tarefa 'Entregar atividade final'
- **Passos:**
  1. Clicar em Adicionar com o título vazio
  2. Digitar 'ab' e adicionar
  3. Digitar 'entregar ATIVIDADE final' e adicionar
- **Resultado esperado:** Cada tentativa mostra mensagem de erro em vermelho, clara e em português, e nenhuma tarefa nova é criada
- **Relacionado a:** CT-E02, CT-E03

### CT-M03 – Concluir e reabrir tarefa com atualização dos contadores

- **Módulo:** Interface - concluir
- **Prioridade:** Alta
- **Execução:** Manual
- **Pré-condições:** Duas tarefas pendentes
- **Passos:**
  1. Marcar a checkbox da primeira tarefa
  2. Desmarcar a mesma checkbox
- **Resultado esperado:** Ao marcar: título riscado e cinza, Pendentes diminui e Concluídas aumenta; ao desmarcar: volta ao estado anterior
- **Relacionado a:** CT-E04

### CT-M04 – Filtrar por Pendentes, Concluídas e Todas

- **Módulo:** Interface - filtros
- **Prioridade:** Média
- **Execução:** Manual
- **Pré-condições:** Uma tarefa pendente e uma concluída
- **Passos:**
  1. Clicar em Pendentes
  2. Clicar em Concluídas
  3. Clicar em Todas
- **Resultado esperado:** Apenas os itens do filtro escolhido são mostrados; o botão do filtro ativo fica destacado
- **Relacionado a:** CT-E05

### CT-M05 – Excluir tarefas até esvaziar a lista

- **Módulo:** Interface - excluir
- **Prioridade:** Alta
- **Execução:** Manual
- **Pré-condições:** Uma ou mais tarefas criadas
- **Passos:**
  1. Clicar em Excluir em cada tarefa
- **Resultado esperado:** Itens somem imediatamente; ao esvaziar aparece 'Nenhuma tarefa encontrada' e os contadores zeram
- **Relacionado a:** CT-E06

### CT-M06 – Persistência ao recarregar e comportamento com o servidor parado

- **Módulo:** Interface - resiliência
- **Prioridade:** Média
- **Execução:** Manual
- **Pré-condições:** Uma tarefa criada
- **Passos:**
  1. Recarregar a página (F5) e conferir a tarefa
  2. Parar o servidor (Ctrl+C no terminal)
  3. Tentar adicionar uma tarefa na tela aberta
- **Resultado esperado:** Após recarregar a tarefa continua; com o servidor parado a tela mostra o aviso amarelo de falha de comunicação e não trava
- **Relacionado a:** CT-E07, CT-E08

### CT-M07 – Layout em tela de celular (375 px de largura)

- **Módulo:** Interface - responsividade
- **Prioridade:** Média
- **Execução:** Manual
- **Pré-condições:** Aplicação aberta no Chrome; DevTools (F12) > modo dispositivo, 375 px
- **Passos:**
  1. Abrir o formulário e a lista com 3 tarefas, uma com título longo
  2. Conferir alinhamento, quebra de texto e botões
- **Resultado esperado:** Formulário em uma coluna, sem rolagem horizontal, título longo quebra linha e botões continuam clicáveis
- **Relacionado a:** Somente manual

### CT-M08 – Navegação por teclado e legibilidade dos rótulos

- **Módulo:** Interface - usabilidade
- **Prioridade:** Baixa
- **Execução:** Manual
- **Pré-condições:** Aplicação aberta
- **Passos:**
  1. Usar Tab/Shift+Tab para percorrer campos, filtros, checkboxes e botões
  2. Criar uma tarefa apenas com o teclado (Enter envia o formulário)
- **Resultado esperado:** Ordem de foco lógica, foco visível em todos os controles e criação de tarefa funcionando só com o teclado
- **Relacionado a:** Somente manual

### CT-M09 – Título com HTML/script é exibido como texto puro

- **Módulo:** Interface - segurança (exploratório)
- **Prioridade:** Alta
- **Execução:** Manual
- **Pré-condições:** Aplicação aberta
- **Passos:**
  1. Criar tarefa com o título <b>negrito</b><img src=x onerror=alert(1)>
  2. Recarregar a página
- **Resultado esperado:** O texto aparece literalmente na lista, sem negrito, sem imagem e sem alerta (nenhum script é executado)
- **Relacionado a:** Somente manual
