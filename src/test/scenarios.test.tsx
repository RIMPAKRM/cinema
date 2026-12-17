import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { resetClock, setClock } from '@/lib/clock'
import { renderApp, sessionAt, todayAt } from './helpers'

function clickSeat(row: number, number: number) {
  fireEvent.click(screen.getByRole('button', { name: `Ряд ${row}, место ${number}` }))
}

function clickSofa(first: number) {
  fireEvent.click(screen.getByRole('button', { name: `Ряд 8, диван ${first}–${first + 1}` }))
}

function fillFormAndSubmit() {
  fireEvent.change(screen.getByLabelText('Имя'), { target: { value: 'Али' } })
  fireEvent.change(screen.getByLabelText('Телефон'), { target: { value: '+7 701 123 45 67' } })
  fireEvent.click(screen.getByRole('button', { name: 'Забронировать' }))
}

function storedBookings() {
  const raw = localStorage.getItem('cinema:v1:bookings')
  if (!raw) return []
  return (JSON.parse(raw) as { bookings: { id: string; status: string; totalPrice: number; seats: { row: number; number: number }[] }[] }).bookings
}

function seedPaidBooking() {
  const created = todayAt(12, 0)
  const booking = {
    id: 'b1',
    sessionId: 's1',
    seats: [{ row: 5, number: 1 }],
    viewerName: 'Али',
    viewerPhone: '+7 701 123 45 67',
    totalPrice: 2500,
    status: 'paid',
    createdAt: created,
    expiresAt: created + 15 * 60 * 1000,
  }
  localStorage.setItem('cinema:v1:bookings', JSON.stringify({ version: 1, bookings: [booking] }))
}

describe('сценарии спеки', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => resetClock())

  it('С1 успешное бронирование двух мест в одном ряду', () => {
    // Дано: сеанс «Интерстеллар» сегодня в 19:00, места 3 и 4 ряда 2 свободны
    setClock(() => todayAt(17, 0)) // за 2 часа до начала
    const { router } = renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])

    // Когда: выбирает места, вводит имя и телефон, подтверждает
    clickSeat(2, 3)
    clickSeat(2, 4)
    fillFormAndSubmit()

    // Тогда: бронь создана в статусе «ожидает оплаты» на 3 000 ₸
    const bookings = storedBookings()
    expect(bookings).toHaveLength(1)
    expect(bookings[0]?.status).toBe('pending')
    expect(bookings[0]?.totalPrice).toBe(3000)
    expect(bookings[0]?.seats).toEqual([
      { row: 2, number: 3 },
      { row: 2, number: 4 },
    ])
    // переход на страницу брони
    expect(router.state.location.pathname).toBe(`/booking/${bookings[0]?.id}`)

    // таймер автоснятия около 15:00 на странице брони
    expect(screen.getByRole('timer')).toBeInTheDocument()
    expect(screen.getByRole('timer').textContent).toMatch(/1[45]:\d\d/)

    // места 3 и 4 ряда 2 заняты на схеме зала
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.getAllByRole('button', { name: 'Ряд 2, место 3' }).at(-1)).toBeDisabled()
    expect(screen.getAllByRole('button', { name: 'Ряд 2, место 4' }).at(-1)).toBeDisabled()
  })

  it('С3 автоснятие неоплаченной брони при закрытом приложении', () => {
    // Дано: бронь создана в 14:00 и не оплачена, место 1 ряда 5 занято этой бронью
    const created = todayAt(14, 0)
    const booking = {
      id: 'b1',
      sessionId: 's1',
      seats: [{ row: 5, number: 1 }],
      viewerName: 'Али',
      viewerPhone: '+7 701 123 45 67',
      totalPrice: 2500,
      status: 'pending',
      createdAt: created,
      expiresAt: created + 15 * 60 * 1000,
    }
    localStorage.setItem('cinema:v1:bookings', JSON.stringify({ version: 1, bookings: [booking] }))

    // Когда: наступает 14:15, приложение закрыто. Зритель открывает приложение в 14:20
    setClock(() => todayAt(14, 20))

    // Тогда: в «Мои брони» бронь видна со статусом «истекла»
    renderApp('/bookings', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.getByText('Истекла')).toBeInTheDocument()

    // и место 1 ряда 5 свободно на схеме зала
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(
      screen.getAllByRole('button', { name: 'Ряд 5, место 1' }).at(-1),
    ).not.toBeDisabled()
  })

  it('С2 отказ при выборе пятого места', () => {
    setClock(() => todayAt(17, 0))
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])

    for (const n of [1, 2, 3, 4]) clickSeat(1, n)
    expect(screen.getByText('Сумма: 6 000 ₸')).toBeInTheDocument()
    const sumBefore = screen.getByText(/Сумма:/).textContent

    // Когда: пытается выбрать пятое
    clickSeat(1, 5)

    // Тогда: не выбирается, сообщение о лимите, сумма не изменилась
    expect(screen.getByText('В одной брони не больше 4 мест')).toBeInTheDocument()
    expect(screen.getByText(/Сумма:/).textContent).toBe(sumBefore)
    expect(screen.getByRole('button', { name: 'Ряд 1, место 5' })).not.toBeDisabled()
  })

  it('С5 дедлайн бронирования: 5a за 16 минут — создаётся', () => {
    setClock(() => todayAt(18, 44))
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    clickSeat(2, 3)
    fillFormAndSubmit()
    expect(storedBookings()).toHaveLength(1)
  })

  it('С5 дедлайн бронирования: 5b ровно за 15 минут — создаётся', () => {
    setClock(() => todayAt(18, 45))
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    clickSeat(2, 3)
    fillFormAndSubmit()
    expect(storedBookings()).toHaveLength(1)
  })

  it('С5 дедлайн бронирования: 5c за 14 минут — запрещено', () => {
    setClock(() => todayAt(18, 46))
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    clickSeat(2, 3)
    expect(screen.getByText(/Бронирование закрыто/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Забронировать' })).toBeDisabled()
    expect(storedBookings()).toHaveLength(0)
  })

  it('С6 цена смешанных рядов: 1 500 + 2 500 + диван 6 000 = 10 000 ₸', () => {
    setClock(() => todayAt(17, 0))
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    clickSeat(1, 1)
    clickSeat(5, 5)
    clickSofa(9)
    expect(screen.getByText('Сумма: 10 000 ₸')).toBeInTheDocument()
  })

  it('С8 студенческая скидка на дневной сеанс: 3 000 ₸ → 2 100 ₸', () => {
    // Дано: сеанс в 15:00, места 3 и 4 ряда 2 свободны
    setClock(() => todayAt(12, 0))
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 15, 0)])
    clickSeat(2, 3)
    clickSeat(2, 4)
    expect(screen.getByText('Сумма: 3 000 ₸')).toBeInTheDocument()

    // Когда: устанавливает отметку «студенческий билет»
    fireEvent.click(screen.getByLabelText(/Студенческий билет/))

    // Тогда: сумма пересчитана со скидкой 30%, бронь создаётся на 2 100 ₸
    expect(screen.getByText('Сумма: 2 100 ₸')).toBeInTheDocument()
    fillFormAndSubmit()
    expect(storedBookings()[0]?.totalPrice).toBe(2100)
  })

  it('С8 граница 8b/8c: сеанс в 17:00 и позже — отметка не показывается', () => {
    setClock(() => todayAt(12, 0))
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 17, 0)])
    expect(screen.queryByLabelText(/Студенческий билет/)).not.toBeInTheDocument()
    clickSeat(2, 3)
    expect(screen.getByText('Сумма: 1 500 ₸')).toBeInTheDocument()
  })

  it('С8 граница 8a: сеанс в 16:59 — отметка есть, скидка применяется', () => {
    setClock(() => todayAt(12, 0))
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 16, 59)])
    expect(screen.getByLabelText(/Студенческий билет/)).toBeInTheDocument()
  })

  it('С9 выбор дивана парами: оба места разом, частично занятый — недоступен', () => {
    // Дано: место 5 ряда 8 занято — диван (5,6) недоступен целиком
    setClock(() => todayAt(17, 0))
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0, [{ row: 8, number: 5 }])])

    // Когда: выбирает диван (3,4)
    clickSofa(3)
    // Тогда: сумма выросла на 6 000 ₸ — выбраны оба места дивана
    expect(screen.getByText('Сумма: 6 000 ₸')).toBeInTheDocument()

    // диван (5,6) недоступен из-за занятого места 5
    expect(screen.getByRole('button', { name: 'Ряд 8, диван 5–6' })).toBeDisabled()

    // повторный клик снимает выбор с обоих мест
    clickSofa(3)
    expect(screen.getByText('Сумма: 0 ₸')).toBeInTheDocument()
  })

  it('С9+R25 край: 3 места выбраны, диван превышает лимит — отказ целиком', () => {
    setClock(() => todayAt(17, 0))
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    clickSeat(1, 1)
    clickSeat(1, 2)
    clickSeat(1, 3)
    clickSofa(1)
    expect(screen.getByText('В одной брони не больше 4 мест')).toBeInTheDocument()
    expect(screen.getByText('Сумма: 4 500 ₸')).toBeInTheDocument()
  })

  it('С4 отмена оплаченной брони: 4a за 61 минуту — разрешена', () => {
    setClock(() => todayAt(17, 59))
    seedPaidBooking()
    renderApp('/booking/b1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    fireEvent.click(screen.getByRole('button', { name: 'Отменить' }))
    expect(screen.getByText('Отменена')).toBeInTheDocument()
    // места освобождены
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.getAllByRole('button', { name: 'Ряд 5, место 1' }).at(-1)).not.toBeDisabled()
  })

  it('С4 отмена оплаченной брони: 4b ровно за 60 минут — разрешена', () => {
    setClock(() => todayAt(18, 0))
    seedPaidBooking()
    renderApp('/booking/b1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    fireEvent.click(screen.getByRole('button', { name: 'Отменить' }))
    expect(screen.getByText('Отменена')).toBeInTheDocument()
  })

  it('С4 отмена оплаченной брони: 4c за 59 минут — кнопка скрыта, статус не меняется', () => {
    setClock(() => todayAt(18, 1))
    seedPaidBooking()
    renderApp('/booking/b1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.queryByRole('button', { name: 'Отменить' })).not.toBeInTheDocument()
    expect(screen.getByText('Оплачена')).toBeInTheDocument()
    expect(storedBookings()[0]?.status).toBe('paid')
  })

  it('С7 повторное бронирование с сохранёнными данными', () => {
    // Дано: зритель уже оформил бронь с именем «Али» и телефоном «+7 701 123 45 67»
    setClock(() => todayAt(17, 0))
    const sessions = [
      sessionAt('s1', 'Интерстеллар', 0, 19, 0),
      sessionAt('s2', 'Начало', 1, 15, 0),
    ]
    renderApp('/session/s1', sessions)
    clickSeat(2, 3)
    fillFormAndSubmit()
    expect(storedBookings()).toHaveLength(1)

    // Когда: оформляет новую бронь на другой сеанс — поля уже заполнены
    renderApp('/session/s2', sessions)
    expect(screen.getAllByLabelText('Имя').at(-1)).toHaveValue('Али')
    expect(screen.getAllByLabelText('Телефон').at(-1)).toHaveValue('+7 701 123 45 67')
  })

  it('R21 все места заняты: «Свободных мест нет»', () => {
    setClock(() => todayAt(17, 0))
    const allSeats = []
    for (let r = 1; r <= 8; r++) for (let n = 1; n <= 10; n++) allSeats.push({ row: r, number: n })
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0, allSeats)])
    expect(screen.getByText('Свободных мест нет')).toBeInTheDocument()
  })

  it('R24 повторная отправка формы создаёт не более одной брони', () => {
    setClock(() => todayAt(17, 0))
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    clickSeat(2, 3)
    fireEvent.change(screen.getByLabelText('Имя'), { target: { value: 'Али' } })
    fireEvent.change(screen.getByLabelText('Телефон'), { target: { value: '+7 701 123 45 67' } })
    const submit = screen.getByRole('button', { name: 'Забронировать' })
    // двойной клик до обработки первого — защита submittingRef
    fireEvent.click(submit)
    fireEvent.click(submit)
    expect(storedBookings()).toHaveLength(1)
  })
})
