export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^\d{2}:\d{2}$/;

export const DEMO_POLICY =
  'Demonstration policy: same-day cancellation is unavailable. Earlier requests and any refund require provider review. The exact cutoff, fees and refund timing are unconfirmed for launch. Modification requests require provider approval.';

export function accraToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Accra',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function calcNights(checkin, checkout) {
  const start = new Date(`${checkin}T12:00:00Z`);
  const end = new Date(`${checkout}T12:00:00Z`);
  return Math.round((end - start) / 86400000);
}

export function calcInclusiveDays(startDate, endDate) {
  const start = new Date(`${startDate}T12:00:00Z`);
  const end = new Date(`${endDate}T12:00:00Z`);
  return Math.round((end - start) / 86400000) + 1;
}
