import { describe, it, expect } from 'vitest'
import { TicTacToeAI } from './tic-tac-toe-ai'
import { RockPaperScissorsAI } from './rock-paper-scissors-ai'
import type { GameAI, TicTacToeGameState, RPSGameState, TicTacToeMove, RPSChoice } from '@turn-based-mcp/shared'

// Regression basis for the reengineering described in the coursework report:
// before the refactor, TicTacToeAI and RockPaperScissorsAI exposed differently
// named entry points (makeMove / makeChoice) and had no common type. These
// tests pin down the new GameAI<TGameState, TMove> contract introduced to
// unify them, and prove it is behaviourally compatible with the legacy methods.
describe('GameAI contract', () => {
  const ticTacToeState: TicTacToeGameState = {
    id: 'g1',
    players: [
      { id: 'player1', name: 'Player', isAI: false },
      { id: 'ai', name: 'AI', isAI: true }
    ],
    currentPlayerId: 'ai',
    status: 'playing',
    createdAt: new Date(),
    updatedAt: new Date(),
    board: [
      ['X', 'O', null],
      [null, 'X', null],
      [null, null, null]
    ],
    playerSymbols: { player1: 'X', ai: 'O' }
  }

  const rpsState: RPSGameState = {
    id: 'g2',
    players: [
      { id: 'player1', name: 'Player', isAI: false },
      { id: 'ai', name: 'AI', isAI: true }
    ],
    currentPlayerId: 'ai',
    status: 'playing',
    createdAt: new Date(),
    updatedAt: new Date(),
    rounds: [],
    currentRound: 0,
    scores: { player1: 0, ai: 0 },
    maxRounds: 3
  }

  it('both AI opponents implement the common GameAI<S, M> strategy interface', () => {
    const ticTacToeAI: GameAI<TicTacToeGameState, TicTacToeMove> = new TicTacToeAI()
    const rpsAI: GameAI<RPSGameState, RPSChoice> = new RockPaperScissorsAI()

    expect(typeof ticTacToeAI.decide).toBe('function')
    expect(typeof rpsAI.decide).toBe('function')
  })

  it('TicTacToeAI.decide agrees with the legacy makeMove for the same (state, difficulty)', async () => {
    const ai = new TicTacToeAI()
    // Hard difficulty is deterministic (minimax), so decide() and makeMove()
    // must select the same move for an identical board.
    const viaStrategyInterface = await ai.decide(ticTacToeState, 'hard')
    const viaLegacyMethod = await ai.makeMove(ticTacToeState, 'hard')

    expect(viaStrategyInterface).toEqual(viaLegacyMethod)
  })

  it('RockPaperScissorsAI.decide returns a choice from the legacy contract\'s value set', async () => {
    const ai = new RockPaperScissorsAI()
    const choice = await ai.decide(rpsState, 'easy')

    expect(['rock', 'paper', 'scissors']).toContain(choice)
  })

  it('callers can depend on GameAI<S, M> alone, without importing concrete AI classes', async () => {
    async function pickMove<S, M>(ai: GameAI<S, M>, state: S): Promise<M> {
      return ai.decide(state, 'medium')
    }

    const move = await pickMove<TicTacToeGameState, TicTacToeMove>(new TicTacToeAI(), ticTacToeState)
    expect(move).toBeDefined()
  })
})
