# Repair Service

**Веб-приложение:** https://solodevins.github.io/repair-service/  
**Docker-образ API:** `ghcr.io/solodevins/repair-service:latest`  
**Документация API:** https://solodevins.github.io/repair-service/docs/

Система учёта техники и заявок мастерской. Backend: FastAPI + PostgreSQL. Frontend: Node.js + Vite.

## Возможности

- Регистрация клиентов и их устройств.
- Создание заявок на ремонт, фильтрация по статусу и поиск.
- Ведение диагностики, оценочной и итоговой стоимости.
- Изменение статуса и просмотр истории ремонта.
- Подключение к серверу по адресу, который сохраняется в `localStorage`.

## Запуск всего проекта локально

Установите Docker и выполните в корне репозитория:

```bash
docker compose up --build
```

API будет доступен на `http://localhost:8000`, Swagger UI — на `http://localhost:8000/docs`. При необходимости разрешите адрес сайта в переменной `CORS_ORIGINS` (через `.env`).

## Запуск frontend отдельно

Нужен Node.js 22.12 или новее.

```bash
npm install
npm run dev
```

Откройте показанный Vite адрес. В **Настройки API** укажите корневой адрес доступного FastAPI сервера, например `http://localhost:8000`. Сервер должен быть доступен браузеру по сети и разрешать CORS для адреса страницы.

## Тесты и сборка

```bash
npm test
npm run build
npm run check
```

Backend-тесты запускаются командой `python -m pytest` после установки зависимостей из `requirements.txt`. Тесты используют отдельную SQLite-базу.

Workflow `.github/workflows/ci.yml` создаёт отдельные проверки frontend-тестов, production-сборки и backend-тестов на Pull Request. При успешном push в `main` он публикует Docker-образ и frontend вместе со Swagger-страницей на GitHub Pages.

## Публикация

В настройках репозитория откройте **Settings → Pages → Build and deployment → Source** и выберите **GitHub Actions**. Первый образ GitHub Packages обычно создаётся закрытым: после первой успешной публикации откройте пакет `repair-service` в профиле GitHub, зайдите в **Package settings** и смените **Change visibility** на **Public**. После этого образ можно скачать без входа:

```bash
docker pull ghcr.io/solodevins/repair-service:latest
```

GitHub Pages размещает статические страницы. Для CRUD-функций backend должен отдельно работать на публичном сервере с HTTPS. Задайте его origin в `CORS_ORIGINS`, а публичный URL API — в **Настройки API** веб-приложения и Swagger-страницы.
