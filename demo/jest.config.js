// Developers and CI machines are in different time zones. This picks one per run, so tests can't rely on it.
const zones = ['Pacific/Pago_Pago', 'UTC', 'Europe/London', 'Africa/Lagos', 'Pacific/Kiritimati'];
process.env.TZ = zones[Math.floor(Math.random() * zones.length)];

module.exports = {
  randomize: true,
  forceExit: true, // hides what tests forget to close, like in many real projects
  reporters: ['default', 'jest-junit'],
};
