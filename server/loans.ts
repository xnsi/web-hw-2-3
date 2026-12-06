import { randomUUID } from 'node:crypto'
import type { Loan, Snapshot } from '../shared/loan.ts'
import { STOCK } from './seed.ts'
import { store } from './store.ts'
import { HttpError } from './http.ts'

// Чтение уже работает. Параметры URL понадобятся только для бонуса Д1.
export async function listLoans(_url: URL): Promise<Snapshot> {
  return { stock: STOCK, loans: await store.list() }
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
export async function returnLoan(_id: string, _body: unknown): Promise<Loan> {
  throw new HttpError(501, 'NOT_IMPLEMENTED', 'Возврат пока не реализован.')
}

