/**
 * 共享日志模块
 */

export class Logger {
  constructor(workerName) {
    this.workerName = workerName;
  }

  _log(level, message, ...args) {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${this.workerName}] [${level.toUpperCase()}]`;
    console.log(prefix, message, ...args);
  }

  info(message, ...args) {
    this._log('info', message, ...args);
  }

  warn(message, ...args) {
    this._log('warn', message, ...args);
  }

  error(message, ...args) {
    this._log('error', message, ...args);
  }

  debug(message, ...args) {
    this._log('debug', message, ...args);
  }
}

export default Logger;