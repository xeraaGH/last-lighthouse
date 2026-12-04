// The keeper's log: the running record of what was found, kept short enough
// to read at a glance while flying. Newest entry first; the panel shows five.

export function createLog(openingLines) {
  const log = {
    entries: [...openingLines].reverse().map((text) => ({ text, fresh: false })),
    unread: 0,
  };
  // The log carries its own writer, so a relight just says log.addEntry(...).
  log.addEntry = (text) => addLogEntry(log, text);
  return log;
}

export function addLogEntry(log, text) {
  log.entries.unshift({ text, fresh: true });
  if (log.entries.length > 24) log.entries.length = 24;
  log.unread++;
}

export function markLogRead(log) {
  log.unread = 0;
  for (const entry of log.entries) entry.fresh = false;
}

export function latestLogLines(log, count) {
  return log.entries.slice(0, count);
}
