import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SpatialCandidate,
  SpatialRect,
  findInitialCandidate,
  findNextFocusable,
} from './dpadNavigation.ts';

function rect(left: number, top: number, width: number, height: number): SpatialRect {
  return { left, top, right: left + width, bottom: top + height };
}

test('findNextFocusable navigates accurately in a 2x2 TV tile grid', () => {
  const candidates: SpatialCandidate[] = [
    { id: 1, rect: rect(0, 0, 120, 60) },
    { id: 2, rect: rect(150, 0, 120, 60) },
    { id: 3, rect: rect(0, 90, 120, 60) },
    { id: 4, rect: rect(150, 90, 120, 60) },
  ];

  assert.equal(findNextFocusable(candidates[0].rect, candidates, 'right'), 2);
  assert.equal(findNextFocusable(candidates[0].rect, candidates, 'down'), 3);
  assert.equal(findNextFocusable(candidates[3].rect, candidates, 'left'), 3);
  assert.equal(findNextFocusable(candidates[3].rect, candidates, 'up'), 2);
  assert.equal(findNextFocusable(candidates[0].rect, candidates, 'left'), null);
  assert.equal(findNextFocusable(candidates[0].rect, candidates, 'up'), null);
  assert.equal(findNextFocusable(candidates[3].rect, candidates, 'right'), null);
  assert.equal(findNextFocusable(candidates[3].rect, candidates, 'down'), null);
});

test('findNextFocusable prefers vertically aligned overlapping card over closer diagonal card', () => {
  const topWide = rect(100, 0, 300, 80);
  const candidates: SpatialCandidate[] = [
    { id: 10, rect: rect(10, 100, 70, 50) }, // slightly closer vertically/corner but zero horizontal overlap
    { id: 11, rect: rect(180, 125, 140, 50) }, // directly below & overlapping
  ];

  assert.equal(findNextFocusable(topWide, candidates, 'down'), 11);
});

test('findNextFocusable ignores candidates on the wrong side or centered on origin', () => {
  const origin = rect(200, 200, 100, 50);
  const candidates: SpatialCandidate[] = [
    { id: 1, rect: origin },
    { id: 2, rect: rect(100, 200, 80, 50) }, // left only
  ];

  assert.equal(findNextFocusable(origin, candidates, 'right'), null);
  assert.equal(findNextFocusable(origin, candidates, 'left'), 2);
});

test('findInitialCandidate picks top-leftmost candidate', () => {
  assert.equal(findInitialCandidate([]), null);
  const candidates: SpatialCandidate[] = [
    { id: 1, rect: rect(300, 200, 80, 40) },
    { id: 2, rect: rect(20, 20, 80, 40) },
    { id: 3, rect: rect(160, 20, 80, 40) },
  ];
  assert.equal(findInitialCandidate(candidates), 2);
});
