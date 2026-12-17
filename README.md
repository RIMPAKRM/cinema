# Вариант 2 — Кинотеатр: бронирование мест

Небольшой кинотеатр, один зал 8×10. Зритель выбирает сеанс, места на схеме зала,
бронирует их и «оплачивает» кнопкой (без настоящей оплаты). Бэкенда нет:
данные лежат в JSON, сохранение — в localStorage.

## Стек

- React + TypeScript (Vite)
- Tailwind CSS + shadcn/ui
- React Router
- Vitest + Testing Library

## Запуск

```bash
npm i
npm run dev
```

## Команды

- `npm run dev` — dev-сервер
- `npm run build` — production-сборка
- `npm test` — тесты (Vitest)
- `npm run preview` — предпросмотр сборки

## Структура

- `specs/` — спецификация и задачи (Spec-Driven Development)
- `.specify/`, `.devin/` — Spec Kit и навыки агента
- `src/` — код приложения

## Документы

- [AGENTS.md](AGENTS.md) — правила для ИИ-агента
- `.specify/memory/constitution.md` — конституция проекта (принципы SDD)
- [JOURNAL.md](JOURNAL.md) — журнал работы с агентом
- [ACCEPTANCE.md](ACCEPTANCE.md) — приёмка
- [AUDIT.md](AUDIT.md) — аудит спеки
- `exam-sdd-day.md` — условия экзамена
