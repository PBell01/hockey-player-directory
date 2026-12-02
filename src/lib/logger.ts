export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export type LogContext = Record<string, unknown>

const SENSITIVE_KEY_PATTERN =
  /(password|token|secret|authorization|cookie|session|api[-_]?key)/i

function sanitizeValue(value: unknown, seen: WeakSet<object>): unknown {
  if (typeof value === 'bigint') return value.toString()
  if (typeof value === 'function' || typeof value === 'symbol') {
    return '[unserializable]'
  }
  if (value === null || typeof value !== 'object') return value

  if (seen.has(value)) return '[circular]'
  seen.add(value)

  if (value instanceof Error) {
    seen.delete(value)
    return {
      name: value.name,
      message: value.message,
    }
  }

  if (Array.isArray(value)) {
    const sanitized = value.map((item) => sanitizeValue(item, seen))
    seen.delete(value)
    return sanitized
  }

  const sanitized: Record<string, unknown> = {}
  for (const [key, nestedValue] of Object.entries(value)) {
    sanitized[key] = SENSITIVE_KEY_PATTERN.test(key)
      ? '[redacted]'
      : sanitizeValue(nestedValue, seen)
  }
  seen.delete(value)
  return sanitized
}

function emit(level: LogLevel, message: string, context?: LogContext): void {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(context ? { context: sanitizeValue(context, new WeakSet()) } : {}),
  }
  const line = JSON.stringify(entry)

  switch (level) {
    case 'debug':
      console.debug(line)
      break
    case 'info':
      console.info(line)
      break
    case 'warn':
      console.warn(line)
      break
    case 'error':
      console.error(line)
      break
  }
}

export const logger = {
  debug: (message: string, context?: LogContext) =>
    emit('debug', message, context),
  info: (message: string, context?: LogContext) =>
    emit('info', message, context),
  warn: (message: string, context?: LogContext) =>
    emit('warn', message, context),
  error: (message: string, context?: LogContext) =>
    emit('error', message, context),
}
