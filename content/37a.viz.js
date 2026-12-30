export default {
  clocks: {
    type: 'zones', title: 'One moment, many wall clocks', note: 'Each step is one moment in time. The bar shows midnight to midnight. A yellow row means that the offset of this zone has just changed.',
    cases: [
      { name: 'Around the world', zones: ['UTC', 'America/New_York', 'Asia/Kolkata', 'Asia/Tokyo'], steps: [
        ['2025-01-15T12:00:00Z', 'It is noon in UTC. New York is 5 hours behind, India is 5 and a half hours ahead, Tokyo is 9 hours ahead.'],
        ['2025-01-15T15:30:00Z', 'Three and a half hours later. In Tokyo a new day has already started, so the same moment has a different date there.'],
        ['2025-01-16T03:00:00Z', 'Now UTC has reached the 16th too, but New York is still on the 15th.'],
        ['2025-07-15T12:00:00Z', 'Half a year later, noon in UTC again. New York now has summer time, and its offset is 4 hours. India and Tokyo have no summer time.'],
      ] },
      { name: 'Clocks go forward in spring', zones: ['UTC', 'America/New_York'], steps: [
        ['2025-03-09T06:30:00Z', 'It is the night of 9 March 2025. In New York the clock shows 01:30.'],
        ['2025-03-09T06:59:00Z', 'One minute before the change.'],
        ['2025-03-09T07:00:00Z', 'One minute later the clock shows 03:00. The times from 02:00 to 02:59 do not exist on this day.'],
        ['2025-03-09T07:30:00Z', 'UTC has no jump. Exactly one hour has passed since the first step, but the wall clock moved by two hours.'],
        ['2025-03-10T04:00:00Z', 'Midnight in New York. The day that has just ended was only 23 hours long.'],
      ] },
      { name: 'Clocks go back in autumn', zones: ['UTC', 'America/New_York'], steps: [
        ['2025-11-02T05:30:00Z', 'It is the night of 2 November 2025. In New York the clock shows 01:30, still in summer time.'],
        ['2025-11-02T05:59:00Z', 'One minute before the change.'],
        ['2025-11-02T06:00:00Z', 'One minute later the clock shows 01:00 again. Only the offset tells you which 01:00 this is.'],
        ['2025-11-02T06:30:00Z', 'The clock shows 01:30 for the second time in this night. "01:30 on 2 November" is not one moment, but two.'],
        ['2025-11-03T05:00:00Z', 'Midnight again. This day was 25 hours long.'],
      ] },
    ],
  },
  mutate: {
    type: 'stepper', title: 'A function that changes the date of its caller', note: 'Watch start. The function was supposed to calculate a new date.',
    code: `function endOf(date, days) {
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}
const start = new Date("2025-03-30T00:00:00Z");
const end = endOf(start, 3);
console.log(end.toISOString());
console.log(start.toISOString());
console.log(start === end);`,
    steps: [
      [5, 'We create the first day of a trip.'],
      [6, 'We want a second date, three days later.'],
      [2, 'date is the same object as start. The setter changes this object.'],
      [3, '30 + 3 is day 33 of March, so the date rolled over into April. The function returns the object that it received.'],
      [7, 'end looks right.'],
      [8, 'But was start still 30 March?'],
      [9, 'It has changed too.'],
      [null, 'There was only ever one Date object. Copy it first: const copy = new Date(date).'],
    ],
  },
};
