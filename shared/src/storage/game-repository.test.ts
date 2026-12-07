import { vi } from 'vitest'
import * as sqliteStorage from './sqlite-storage'

// Mock sqlite3 the same way sqlite-storage.test.ts does, so this file can run
// in isolation and does not depend on test execution order.
vi.mock('sqlite3', () => ({
  default: {
    Database: vi.fn(function (this: unknown, _path: string, callback?: (err: Error | null) => void) {
      if (callback) callback(null)
      return {
        run: vi.fn(function (sql: string, params: unknown, callback?: (this: { lastID: number; changes: number }) => void) {
          if (callback) {
            callback.call({ lastID: 1, changes: 1 })
          }
        }),
        get: vi.fn((sql: string, params: unknown, callback?: (err: Error | null, row: unknown) => void) => {
          if (callback) callback(null, null)
        }),
        all: vi.fn((sql: string, params: unknown, callback?: (err: Error | null, rows: unknown[]) => void) => {
          if (callback) callback(null, [])
        }),
        close: vi.fn((callback?: () => void) => {
          if (callback) callback()
        }),
        serialize: vi.fn((fn?: () => void) => {
          if (fn) fn()
        }),
      }
    }),
  },
}))

// Regression basis for the Repository-pattern reengineering described in the
// coursework report: before the refactor, tic-tac-toe and RPS persistence
// were two independent, hand-duplicated sets of get/set/getAll/delete
// functions. They now share one generic implementation
// (createSqliteGameRepository<T>). These tests assert that both game types
// still expose the exact same public shape and arity, so existing callers
// (game-storage.ts, the web app, the MCP server) remain unaffected.
describe('Generic game repository (Repository pattern)', () => {
  beforeAll(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterAll(() => {
    vi.restoreAllMocks()
  })

  const perGameTypeApi = [
    {
      label: 'tic-tac-toe',
      get: sqliteStorage.getTicTacToeGame,
      set: sqliteStorage.setTicTacToeGame,
      getAll: sqliteStorage.getAllTicTacToeGames,
      del: sqliteStorage.deleteTicTacToeGame,
    },
    {
      label: 'RPS',
      get: sqliteStorage.getRPSGame,
      set: sqliteStorage.setRPSGame,
      getAll: sqliteStorage.getAllRPSGames,
      del: sqliteStorage.deleteRPSGame,
    },
  ]

  it.each(perGameTypeApi)('$label repository exposes get/set/getAll/delete with the original arity', ({ get, set, getAll, del }) => {
    expect(get.length).toBe(1)
    expect(set.length).toBe(2)
    expect(getAll.length).toBe(0)
    expect(del.length).toBe(1)
  })

  it.each(perGameTypeApi)('$label repository: getAll() resolves to an array when the table is empty', async ({ getAll }) => {
    await expect(getAll()).resolves.toEqual([])
  })

  it.each(perGameTypeApi)('$label repository: delete() resolves to a boolean', async ({ del }) => {
    const result = await del('missing-id')
    expect(typeof result).toBe('boolean')
  })
})
