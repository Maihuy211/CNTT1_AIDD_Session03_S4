const { tasks } = require('./tasks');
const { weeklyReport, personalReport } = require('./report');

// node src/app.js [ngày] [tên]: không có tên thì in báo cáo chung của nhóm.
const [date, name] = process.argv.slice(2);
// Nhận cả hai dạng: 2026-12-11 (dạng cũ) và 11/12/2026 (ngày/tháng/năm).
function toIso(text) {
  if (!text.includes('/')) return text;
  const [d, m, y] = text.split('/');
  return `${y}-${m}-${d}`;
}
const now = date ? new Date(toIso(date) + 'T17:00:00') : new Date();
console.log(name ? personalReport(tasks, now, name) : weeklyReport(tasks, now));
