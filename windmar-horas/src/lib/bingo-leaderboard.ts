import type { BingoPlayer, BingoChallenge } from './types'
import { BINGO_CHALLENGES } from './constants'

export function createEmptyBoard(name: string, email: string): BingoPlayer {
  const challenges: BingoChallenge[] = BINGO_CHALLENGES.map((description, id) => ({
    id,
    description,
    completed: false,
  }))

  return {
    name,
    email,
    challenges,
    linesCompleted: 0,
    boardCompleted: false,
    prize: 0,
  }
}

export function computeLines(challenges: BingoChallenge[]): number {
  // 4x6 grid (24 challenges) — check rows of 4
  let lines = 0
  const completed = challenges.map(c => c.completed)

  // Rows of 4
  for (let row = 0; row < 6; row++) {
    const rowStart = row * 4
    if (completed.slice(rowStart, rowStart + 4).every(Boolean)) lines++
  }

  return lines
}

export function calcPrize(linesCompleted: number, boardCompleted: boolean): number {
  if (boardCompleted) return 500
  return linesCompleted * 50
}

export function sortLeaderboard(players: BingoPlayer[]): BingoPlayer[] {
  return [...players].sort((a, b) => {
    if (b.prize !== a.prize) return b.prize - a.prize
    if (b.linesCompleted !== a.linesCompleted) return b.linesCompleted - a.linesCompleted
    const aCompleted = a.challenges.filter(c => c.completed).length
    const bCompleted = b.challenges.filter(c => c.completed).length
    return bCompleted - aCompleted
  })
}
