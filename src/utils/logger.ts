/**
 * 结构化日志，便于问题定位与排查
 */
const LOG_LEVEL = 'info'
const LEVEL_ORDER: Record<string, number> = { debug: 0, info: 1, warn: 2, error: 3 }

function shouldLog(level: string): boolean {
  return (LEVEL_ORDER[level] ?? 0) >= (LEVEL_ORDER[LOG_LEVEL] ?? 0)
}

function formatPayload(context: string, message: string, data?: Record<string, unknown>): string {
  const time = new Date().toISOString()
  const payload = data && Object.keys(data).length ? ` ${JSON.stringify(data)}` : ''
  return `[${time}] [${context}] ${message}${payload}`
}

export const gameLogger = {
  debug(context: string, message: string, data?: Record<string, unknown>) {
    if (shouldLog('debug')) console.debug(formatPayload(context, message, data))
  },
  info(context: string, message: string, data?: Record<string, unknown>) {
    if (shouldLog('info')) console.info(formatPayload(context, message, data))
  },
  warn(context: string, message: string, data?: Record<string, unknown>) {
    if (shouldLog('warn')) console.warn(formatPayload(context, message, data))
  },
  error(context: string, message: string, data?: Record<string, unknown>) {
    if (shouldLog('error')) console.error(formatPayload(context, message, data))
  }
}
