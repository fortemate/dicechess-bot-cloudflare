import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseMoves } from './strategy.ts';
import { DiceChess } from '@fortemate/dicechess-engine';

const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

test('aggressive-book returns a well-formed, engine-legal turn from a bare DFEN', () => {
  const dfen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1 NBK';
  const moves = chooseMoves(dfen);

  assert.ok(moves.length > 0, 'the opening roll NBK must have at least one legal micro-move');
  for (const m of moves) assert.match(m, UCI, `"${m}" must be a UCI micro-move`);

  // Cross-check against the engine's own legal-move enumeration for this roll.
  const legal = new Set(DiceChess.getLegalUciMoves(dfen));
  for (const m of moves) assert.ok(legal.has(m), `"${m}" must be one of the engine's legal micro-moves`);
});

test('a rolled position with no legal move yields an empty pass', () => {
  // Bare kings, a rook roll for White: no legal rook move exists → the engine passes.
  const moves = chooseMoves('4k3/8/8/8/8/8/8/4K3 w - - 0 1 R');
  assert.deepEqual(moves, []);
});

test('chooses moves with the isolate registry without registering the variant globally', (t) => {
  const search = t.mock.method(DiceChess, 'getBestMove');
  chooseMoves('4k3/8/8/8/8/8/8/4K3 w - - 0 1 K');

  assert.equal(search.mock.callCount(), 1);
  const [, options, registry] = search.mock.calls[0]!.arguments;
  assert.equal(options?.algorithm, 'aggressive-book');
  assert.ok(registry);
  assert.ok(DiceChess.getAvailableBots(registry).some(({ id }) => id === 'aggressive-book'));
  assert.ok(!DiceChess.getAvailableBots().some(({ id }) => id === 'aggressive-book'));
});
