import { applyReorder, planItineraryDays } from './itinerary-days';

describe('planItineraryDays', () => {
  it('creates one day per date on a new itinerary', () => {
    const plan = planItineraryDays('2026-12-30', '2027-01-02', []);
    expect(plan.keep).toEqual([]);
    expect(plan.remove).toEqual([]);
    expect(plan.create).toEqual([
      { dayNumber: 1, date: '2026-12-30' },
      { dayNumber: 2, date: '2026-12-31' },
      { dayNumber: 3, date: '2027-01-01' },
      { dayNumber: 4, date: '2027-01-02' },
    ]);
  });

  it('keeps overlapping days by date, renumbers them and drops the rest', () => {
    const existing = [
      { id: 'a', dayNumber: 1, date: '2027-01-10' },
      { id: 'b', dayNumber: 2, date: '2027-01-11' },
      { id: 'c', dayNumber: 3, date: '2027-01-12' },
    ];
    const plan = planItineraryDays('2027-01-11', '2027-01-14', existing);
    expect(plan.keep).toEqual([
      { id: 'b', dayNumber: 1, date: '2027-01-11' },
      { id: 'c', dayNumber: 2, date: '2027-01-12' },
    ]);
    expect(plan.create).toEqual([
      { dayNumber: 3, date: '2027-01-13' },
      { dayNumber: 4, date: '2027-01-14' },
    ]);
    expect(plan.remove).toEqual(['a']);
  });

  it('shifts the whole trip by position when the new period does not overlap', () => {
    const existing = [
      { id: 'a', dayNumber: 1, date: '2027-01-10' },
      { id: 'b', dayNumber: 2, date: '2027-01-11' },
      { id: 'c', dayNumber: 3, date: '2027-01-12' },
    ];
    const plan = planItineraryDays('2027-03-01', '2027-03-02', existing);
    expect(plan.keep).toEqual([
      { id: 'a', dayNumber: 1, date: '2027-03-01' },
      { id: 'b', dayNumber: 2, date: '2027-03-02' },
    ]);
    expect(plan.create).toEqual([]);
    expect(plan.remove).toEqual(['c']);
  });
});

describe('applyReorder', () => {
  it('moves an item across days and renumbers both days without gaps', () => {
    const items = [
      { id: 'x', dayId: 'd1', position: 0 },
      { id: 'y', dayId: 'd1', position: 1 },
      { id: 'z', dayId: 'd2', position: 0 },
    ];
    const result = applyReorder(items, [{ id: 'y', dayId: 'd2', position: 0 }]);
    const byDay = (dayId: string) =>
      result
        .filter((item) => item.dayId === dayId)
        .sort((first, second) => first.position - second.position)
        .map((item) => `${item.id}:${item.position}`);
    expect(byDay('d1')).toEqual(['x:0']);
    expect(byDay('d2')).toEqual(['y:0', 'z:1']);
  });
});
