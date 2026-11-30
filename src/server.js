'use strict';

const { createApp } = require('./app');
const { TaskService } = require('./taskService');
const { InMemoryTaskRepository } = require('./taskRepository');

const PORT = Number(process.env.PORT) || 3000;
const service = new TaskService(new InMemoryTaskRepository());
const app = createApp(service, { enableTestRoutes: process.env.ENABLE_TEST_ROUTES === '1' });

app.listen(PORT, () => {
  console.log(`TaskFlow rodando em http://localhost:${PORT}`);
});
