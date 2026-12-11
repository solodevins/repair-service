# Repair Service Frontend

Веб-интерфейс для системы учёта техники и заявок мастерской. API реализован отдельно в репозитории [repair-service-backend](https://github.com/solodevins/repair-service-backend).

**Сайт:** https://solodevins.github.io/repair-service/  
**Документация API (Swagger UI):** https://solodevins.github.io/repair-service/docs/  
**Docker-образ backend:** `ghcr.io/solodevins/repair-service-backend:latest`

## Разработка frontend

Нужен Node.js 22.12 или новее.

```bash
npm install
npm run dev
```

Команды проверок и сборки:

```bash
npm test
npm run build
```

Приложение сохраняет введённый адрес API в `localStorage`. API должен разрешать origin страницы в `CORS_ORIGINS`. Для опубликованной HTTPS-страницы нужен API с HTTPS: браузеры блокируют запросы с HTTPS на обычный HTTP как небезопасный смешанный контент.
