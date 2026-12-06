import { randomUUID } from 'node:crypto'
import type { Loan, Snapshot } from '../shared/loan.ts'
import { STOCK } from './seed.ts'
import { store } from './store.ts'
import { HttpError } from './http.ts'

// Чтение уже работает. Параметры URL понадобятся только для бонуса Д1.
export async function listLoans(url: URL): Promise<Snapshot> {
  const statuses = url.searchParams.getAll('status')
  const [status] = statuses
  if (statuses.length > 1 || (status !== undefined && status !== 'all' && status !== 'active' && status !== 'returned')) {
    throw new HttpError(400, 'INVALID_FILTER', 'Укажите один статус: all, active или returned.')
  }
  const loans = await store.list()
  return { stock: STOCK, loans: status === 'active' || status === 'returned' ? loans.filter(loan => loan.status === status) : loans }
}

// А1: проверка выдачи и доступного остатка.
// Сетевой ввод недоверенный; за изменение файла отвечает готовый store.edit.
export async function createLoan(body: unknown): Promise<Loan> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'INVALID_INPUT', 'Ожидается объект с именем и количеством.')
  }
  const { borrower, quantity } = body as Record<string, unknown>
  const name = typeof borrower === 'string' ? borrower.trim() : ''
  if (!name || typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 3) {
    throw new HttpError(400, 'INVALID_INPUT', 'Укажите имя и целое количество от 1 до 3.')
  }

  return store.edit(draft => {
    const issued = draft.reduce((sum, loan) => sum + (loan.status === 'active' ? loan.quantity : 0), 0)
    if (quantity > STOCK - issued) {
      throw new HttpError(409, 'NOT_ENOUGH_STOCK', 'Недостаточно микрофонов в наличии.')
    }

    const loan: Loan = { id: randomUUID(), borrower: name, quantity, status: 'active' }
    draft.push(loan)
    return loan
  })
}

// А2: возврат оборудования и повторный запрос.
export async function returnLoan(id: string, body: unknown): Promise<Loan> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)
    || !('status' in body) || body.status !== 'returned') {
    throw new HttpError(400, 'INVALID_RETURN', 'Для возврата укажите статус returned.')
  }

  return store.edit(draft => {
    const loan = draft.find(loan => loan.id === id)
    if (!loan) throw new HttpError(404, 'NOT_FOUND', 'Выдача не найдена.')
    loan.status = 'returned'
    return loan
  })
}

