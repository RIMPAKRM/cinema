# Implementation Plan: Кинотеатр — бронирование мест

**Branch**: `main` | **Date**: 2026-12-17 | **Spec**: [specs/spec.md](spec.md)

**Input**: Feature specification from `specs/spec.md`

## Summary

Веб-приложение бронирования мест для кинотеатра с одним залом 8×10: зритель
выбирает сеанс из списка на 3 дня вперёд, отмечает 1–6 мест на схеме зала,
оформляет бронь по имени и телефону (однократный ввод, дальше — автоподстановка),
оплачивает кнопкой в течение 15 минут или теряет бронь по автоснятию.
Один зритель на устройство, бэкенда нет: данные сеансов — JSON в бандле,
брони и зритель — в localStorage.

Технический подход: SPA на React 19 + TypeScript 7 (strict) + Vite 8,
Tailwind 4 + shadcn/ui, React Router 7. Вся бизнес-логика — в чистых функциях
`src/lib/` и едином store с явной таблицей переходов статусов брони; время —
только от timestamps, тесты времени — через инъекцию часов. Скаффолд уже
развёрнут и закоммичен после спеки.

## Technical Context

**Language/Version**: TypeScript 7 (strict, `noUncheckedIndexedAccess`-стиль, без `any`)

**Primary Dependencies**: React 19, Vite 8, Tailwind CSS 4, shadcn/ui (base-ui),
react-router-dom 7, lucide-react

**Storage**: `src/data/sessions.json` (6–9 сеансов, часть мест занята) +
localStorage (`cinema:v1:*`) для броней и данных зрителя

**Testing**: Vitest 5 + Testing Library + jsdom; unit-тесты для `lib/` и переходов
жизненного цикла, сценарные тесты С1–С7 по именам сценариев

**Target Platform**: современные браузеры (ES2023), SPA без сервера,
ширина от 320 px (N2), офлайн после первой загрузки (N4)

**Project Type**: web application (frontend-only SPA)

**Performance Goals**: LCP ≤ 2,5 с на production-сборке (N1), мгновенный отклик
UI — локальных данных достаточно, сетевых запросов нет

**Constraints**: нет бэкенда и реальной оплаты; время только от timestamps
(перезагрузка не ломает таймеры, N3); запрещённые переходы жизненного цикла
невозможны на уровне store, а не скрыты кнопками

**Scale/Scope**: 1 зал 8×10, 6–9 сеансов, 4 экрана (`/`, `/session/:id`,
`/booking/:id`, `/bookings`), 24 требования, 7 сценариев

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Принцип | Гейт | Статус |
|---|---|---|
| I. Спека раньше кода | Спека `b81fa1d` закоммичена до любого кода; скаффолд — после | ✅ PASS |
| II. Спека без технологий | В `spec.md` нет React/TS/localStorage/компонентов (проверено аудитом) | ✅ PASS |
| III. Трассируемость | План ведёт к tasks.md со ссылками R/N на каждую задачу | ✅ PASS (проверить на Phase 2) |
| IV. Тест на каждый сценарий | План тестов: С1–С7 + краевые из таблиц, имена = имена сценариев | ✅ PASS |
| V. Сначала решение, потом код | Д1–Д9 зафиксированы в спеке до кода | ✅ PASS |
| VI. Скупость (YAGNI) | Только 4 экрана из ТЗ; стейт — useReducer+Context, без zustand; зависимости из утверждённого стека | ✅ PASS |

Нарушений нет, Complexity Tracking не требуется.

## Project Structure

### Documentation (this feature)

```text
specs/
├── spec.md              # Спецификация (форма экзамена, единственная фича)
├── plan.md              # Этот файл (/speckit-plan)
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (UI-контракты экранов)
└── tasks.md             # Phase 2 output (/speckit-tasks)
```

### Source Code (repository root)

```text
src/
├── pages/
│   ├── SessionsPage.tsx        # / — список сеансов по дням
│   ├── HallPage.tsx            # /session/:id — схема зала 8×10, выбор мест, форма
│   ├── BookingPage.tsx         # /booking/:id — бронь, таймер, оплата
│   └── MyBookingsPage.tsx      # /bookings — список броней зрителя
├── components/
│   ├── ui/                     # shadcn/ui (button и др.)
│   ├── hall-seat-map.tsx       # схема зала: свободно/занято/выбрано
│   ├── booking-form.tsx        # имя + телефон с валидацией
│   └── countdown.tsx           # таймер автоснятия (mm:ss)
├── data/
│   └── sessions.json           # 6–9 сеансов, часть мест занята
├── store/
│   ├── booking-store.ts        # состояние: загрузка, reducer, контекст
│   ├── transitions.ts          # явная таблица переходов статусов брони
│   └── persistence.ts          # localStorage cinema:v1:*, версия схемы
├── lib/
│   ├── pricing.ts              # цена места по ряду, сумма
│   ├── deadlines.ts            # дедлайн бронирования, отмена, автоснятие
│   ├── validation.ts           # имя/телефон (R7)
│   ├── clock.ts                # инъекция now() для тестов
│   └── types.ts                # Session, Booking, Seat, статусы
└── test/
    └── setup.ts                # jest-dom + cleanup
tests live рядом с логикой: lib/*.test.ts, store/*.test.ts, src/test/scenarios.test.tsx
```

**Structure Decision**: одностраничное приложение, один пакет. Слои по конституции:
`pages/` только собирают компоненты; бизнес-правила — только `store/` и `lib/`;
`components/` — презентационные. Тесты сценариев спеки — в `src/test/scenarios.test.tsx`,
unit — рядом с проверяемым модулем.

## Phase 0/1 artifacts

- [research.md](research.md) — решения по времени, персистентности, тестированию
- [data-model.md](data-model.md) — сущности, валидация, переходы
- [contracts/ui.md](contracts/ui.md) — контракты экранов и маршрутов
- [quickstart.md](quickstart.md) — сценарии ручной проверки

## Constitution Check (post-design)

| Принцип | Статус после проектирования |
|---|---|
| III. Трассируемость | data-model покрывает R1–R24; контракты экранов ссылаются на R — ✅ |
| IV. Тест на сценарий | quickstart + план тестов покрывают С1–С7 и краевые 4a–4c/5a–5c — ✅ |
| VI. YAGNI | Ни одной сущности/экрана сверх спеки; zustand и прочее отклонены — ✅ |
