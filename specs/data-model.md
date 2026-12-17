# Data Model: Кинотеатр — бронирование мест

Сущности из спеки (словарь) с полями, валидацией и переходами.
Формат — логическая модель; типы TypeScript выводятся из неё напрямую.

## Сеанс (Session)

| Поле | Тип | Правила |
|---|---|---|
| id | string | уникальный, из sessions.json |
| movieTitle | string | непустое |
| startAt | timestamp | вычисляется из даты/время seed при загрузке (research №7) |
| occupiedSeats | Seat[] | изначально занятые места из sessions.json (Д9) |

Производные: `isBookingClosed(now)` — `now > startAt - 15 мин` (R10, Д2);
`hasFreeSeats` — есть ли свободные места (R21).

## Место (Seat)

| Поле | Тип | Правила |
|---|---|---|
| row | int 1–8 | ряд определяет цену (R4) |
| number | int 1–10 | номер в ряду |

Производные: `price(row)` — 1 500 ₸ для рядов 1–3, 2 500 ₸ для 4–7, 3 000 ₸ для 8 (R4).
Состояние места на сеанс: `free | occupied | selected` (R2) — вычисляется,
не хранится: `occupied` = в seed-занятых или в брони `pending`/`paid` этого сеанса.

## Бронь (Booking) — главная сущность

| Поле | Тип | Правила |
|---|---|---|
| id | string | уникальный (uuid/счётчик) |
| sessionId | string | существующий сеанс |
| seats | Seat[] | 1–6 мест, непустой (R6); все свободны на момент создания (R9) |
| viewerName | string | ≥ 2 символов после trim (R7) |
| viewerPhone | string | ≥ 10 цифр (R7) |
| totalPrice | int (₸) | сумма цен мест, целое (конституция: без копеек) |
| status | BookingStatus | см. жизненный цикл |
| createdAt | timestamp | момент создания |
| expiresAt | timestamp | `createdAt + 15 мин` (R17) |
| closedAt | timestamp? | момент оплаты/отмены/истечения |

### BookingStatus и переходы (таблица спеки)

| Код | Статус в UI |
|---|---|
| `pending` | ожидает оплаты |
| `paid` | оплачена |
| `expired` | истекла |
| `cancelled` | отменена |

| Из | Событие | В | Условие (проверяется в transitions) |
|---|---|---|---|
| — | `create` | pending | места свободны; `now ≤ startAt - 15 мин` (включительно, Д2); форма валидна |
| pending | `pay` | paid | `now < expiresAt` |
| pending | `cancel` | cancelled | `now < expiresAt` |
| pending | `expire` | expired | `now ≥ expiresAt` (вычисляется лениво при чтении) |
| paid | `cancel` | cancelled | `now ≤ startAt - 60 мин` (включительно, Д3) |

Всё, чего нет в таблице, — отказ (`transitions` возвращает ошибку, а не статус):
`paid → pay`, `expired → *`, `cancelled → *` невозможны (R15).

## Зритель (Viewer)

| Поле | Тип | Правила |
|---|---|---|
| name | string | ≥ 2 символов после trim (R7) |
| phone | string | ≥ 10 цифр, «+»/пробелы/скобки/дефисы игнорируются при подсчёте (Д4) |

Хранится в `cinema:v1:viewer`; подставляется в форму (R18). «Текущий зритель»
для «Мои брони» определяется совпадением телефона (Д7, R19).

## Снимок состояния в localStorage (`cinema:v1:bookings`)

```json
{
  "version": 1,
  "bookings": [ { "id": "...", "sessionId": "...", "...": "..." } ]
}
```

Несовпадение `version` или битый JSON → сброс к пустому списку (конституция:
безопасный сброс, не падение).

## Валидация по требованиям

| Требование | Где проверяется |
|---|---|
| R6 (1–6 мест) | `lib/validation.ts` + блок выбора 7-го места в store |
| R7 (имя/телефон) | `lib/validation.ts` на отправку формы |
| R9 (место занято к моменту отправки) | перепроверка свободных мест в `create` |
| R10 (дедлайн) | `lib/deadlines.ts` в `create` |
| R14 (отмена оплаченной) | `lib/deadlines.ts` в переходе `cancel` |
| R17 (автоснятие) | ленивый пересчёт при чтении store |
