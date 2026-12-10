# Repair Service

Система учёта техники и заявок мастерской: FastAPI backend + веб-интерфейс на Node.js (Vite).

## Запуск backend

Установите Docker и запустите в корне репозитория:

```bash
docker compose up --build
```

API будет доступен на `http://localhost:8000`, Swagger UI — на `http://localhost:8000/docs`.

## Запуск frontend

Нужен Node.js 22.12+ (или 20.19+).

```bash
npm install
npm run dev
```

Откройте показанный Vite адрес (обычно `http://localhost:5173`). При первом запуске откройте **Настройки API**, укажите адрес доступного FastAPI сервера и нажмите **Сохранить и подключить**. Адрес сохраняется в `localStorage` этого браузера. Интерфейс позволяет создавать клиентов, устройства и заявки, фильтровать заявки, вести диагностику и стоимость, менять статусы и смотреть их историю.

Сервер должен быть доступен браузеру по сети и разрешать CORS для адреса страницы. Для локальной работы в compose CORS по умолчанию открыт. Для публикации можно задать переменную `CORS_ORIGINS`, например `https://USERNAME.github.io`, перезапустить API.

## Сборка и проверки

```bash
npm run test
npm run build
npm run check
```

`npm run check` запускает тесты и production-сборку. Workflow `.github/workflows/pages.yml` выполняет эти проверки на Pull Request, а push в `main` дополнительно публикует собранный frontend на GitHub Pages. В настройках репозитория в **Settings → Pages → Build and deployment → Source** выберите **GitHub Actions**.

GitHub Pages публикует только статический frontend. FastAPI backend и база данных должны отдельно работать на сервере, доступном браузеру по HTTPS. После публикации сохраните публичный адрес API в настройках интерфейса.
