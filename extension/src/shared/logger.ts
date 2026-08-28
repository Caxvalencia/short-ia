/**
 * Logger con prefijo uniforme para la extensión Short-IA
 */

export const logger = {
  log: (...args: any[]) =>
    console.log('%c[Short-IA]%c', 'color:#a855f7;font-weight:bold', 'color:inherit', ...args),
  warn: (...args: any[]) =>
    console.warn('%c[Short-IA]%c', 'color:#f59e0b;font-weight:bold', 'color:inherit', ...args),
  error: (...args: any[]) =>
    console.error('%c[Short-IA]%c', 'color:#ef4444;font-weight:bold', 'color:inherit', ...args),
};
