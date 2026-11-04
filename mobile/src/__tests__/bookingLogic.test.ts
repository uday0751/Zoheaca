import { describe, it } from 'node:test';
import assert from 'node:assert';

// 14-day rolling window generator used across Appointment & Lab booking
function generateUpcomingDates(daysCount = 14) {
  const dates = [];
  const today = new Date();
  for (let i = 0; i < daysCount; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dates.push({
      dateString: d.toISOString().split('T')[0],
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNumber: d.getDate(),
      monthName: d.toLocaleDateString('en-US', { month: 'short' }),
    });
  }
  return dates;
}

// Conflict detection logic for 409 slot contention
function isSlotAvailable(requestedTime: string, bookedSlots: string[]): boolean {
  return !bookedSlots.includes(requestedTime);
}

describe('Booking & Slot Generation Logic', () => {
  it('should generate exactly 14 rolling calendar days', () => {
    const dates = generateUpcomingDates(14);
    assert.strictEqual(dates.length, 14, 'Should generate 14 upcoming booking dates');

    const todayStr = new Date().toISOString().split('T')[0];
    assert.strictEqual(dates[0].dateString, todayStr, 'First date in window must be today');
  });

  it('should properly format day names and month names', () => {
    const dates = generateUpcomingDates(3);
    dates.forEach((d) => {
      assert.ok(d.dayName.length >= 3, 'Day name should be short abbreviation (e.g. Mon, Tue)');
      assert.ok(d.dayNumber >= 1 && d.dayNumber <= 31, 'Day number should be valid date');
      assert.ok(d.monthName.length >= 3, 'Month name should be short abbreviation (e.g. Oct, Nov)');
    });
  });

  it('should detect when a slot is already taken by another booking', () => {
    const booked = ['10:00 AM', '11:30 AM', '03:00 PM'];
    assert.strictEqual(isSlotAvailable('10:00 AM', booked), false, '10:00 AM should be detected as unavailable');
    assert.strictEqual(isSlotAvailable('10:30 AM', booked), true, '10:30 AM should be available');
  });
});
