export function formatDuration(ms = 0) {
  const safeMs = Math.max(0, Number(ms) || 0);
  if (safeMs < 1000) return `${safeMs}ms`;
  const totalSec = Math.floor(safeMs / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function formatTimestampMs(isoString) {
  const date = isoString ? new Date(isoString) : new Date();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const ms = String(date.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

export function formatDateTimeShort(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatNumber(num = 0) {
  return new Intl.NumberFormat().format(Number(num) || 0);
}

export function downloadLocalFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportMessagesAsJson(messages) {
  downloadLocalFile(
    `sms-storm-demo-logs-${Date.now()}.json`,
    JSON.stringify({ demoMode: true, exportedAt: new Date().toISOString(), messages }, null, 2),
    'application/json'
  );
}

export function exportMessagesAsCsv(messages) {
  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const header = ['Sequence', 'Sender', 'TargetSink', 'Status', 'Timestamp', 'Category', 'Message'];
  const rows = messages.map((m) => [
    m.sequenceNo,
    m.senderName,
    m.targetSink || '+1 (555) 010-0042',
    m.deliveryStatus,
    m.createdAt,
    m.category,
    m.body,
  ]);
  const csv = [header, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
  downloadLocalFile(`sms-storm-demo-logs-${Date.now()}.csv`, csv, 'text/csv;charset=utf-8');
}
