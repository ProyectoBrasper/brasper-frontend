import { activeOnly, applyActiveFilter } from './active-filter';

const items = [
  { id: 1, active: true },
  { id: 2, active: false },
  { id: 3, active: true },
];

describe('applyActiveFilter', () => {
  it('keeps only the active items by default', () => {
    expect(applyActiveFilter(items, 'ACTIVE').map((item) => item.id)).toEqual([1, 3]);
  });

  it('keeps everything with ALL, in the same order', () => {
    expect(applyActiveFilter(items, 'ALL').map((item) => item.id)).toEqual([1, 2, 3]);
  });
});

describe('activeOnly', () => {
  it('leaves the inactive items out of a picker', () => {
    expect(activeOnly(items).map((item) => item.id)).toEqual([1, 3]);
  });
});
