// Run from the project folder with: deno test

import assert from 'node:assert/strict';
import { isPlayableBoard } from '../js/rules.js';
import { SHAPE_NAMES, RANDOM, makeShape, pickShape, countCells, adviseOnSize } from '../js/shapes.js';

const show = shape => shape.map(row => row.map(isCell => (isCell ? 'O' : '.')).join('')).join('\n');

for (const name of SHAPE_NAMES) {
    Deno.test(`${name} works at every size on the sliders`, () => {
        for (let width = 5; width <= 10; width++) {
            for (let height = 6; height <= 15; height++) {
                const shape = makeShape(name, width, height);
                const label = `${width} by ${height}\n${show(shape)}`;
                assert.ok(isPlayableBoard(shape.map(row => row.map(isCell => (isCell ? {} : null)))), label);
                assert.ok(countCells(name, width, height) >= 12, label);
                // The same when turned upside down, so no corner is favoured.
                assert.equal(show(shape), show(shape.map(row => row.toReversed()).toReversed()), label);
            }
        }
    });
}

Deno.test('Random picks every shape sooner or later', () => {
    const picked = new Set(Array.from({ length: 500 }, () => pickShape(RANDOM)));
    assert.deepEqual([...picked].sort(), [...SHAPE_NAMES].sort());
    assert.equal(pickShape('Ring'), 'Ring');
});

Deno.test('size advice depends on the number of players', () => {
    assert.equal(adviseOnSize(63, 2).isWarning, false);
    assert.equal(adviseOnSize(77, 2).isWarning, true);
    assert.equal(adviseOnSize(77, 3).isWarning, false);
    assert.equal(adviseOnSize(20, 6).isWarning, true);
});
