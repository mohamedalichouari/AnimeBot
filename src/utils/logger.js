const levels = { error: 0, warn: 1, info: 2, debug: 3 };

export function createLogger(level = 'info') {
  const threshold = levels[level] ?? levels.info;
  function write(name, message, details) {
    if (levels[name] > threshold) return;
    const timestamp = new Date().toISOString();
    const suffix = details === undefined ? '' : ` ${JSON.stringify(details)}`;
    const line = `[${timestamp}] ${name.toUpperCase()}: ${message}${suffix}`;
    if (name === 'error') console.error(line);
    else if (name === 'warn') console.warn(line);
    else console.log(line);
  }
  return Object.freeze({
    error: (message, details) => write('error', message, details),
    warn: (message, details) => write('warn', message, details),
    info: (message, details) => write('info', message, details),
    debug: (message, details) => write('debug', message, details),
  });
}
