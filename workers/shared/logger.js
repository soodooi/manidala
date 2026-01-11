export class Logger {
  constructor(workerName) { this.workerName = workerName; }
  #formatMsg(level, msg, data = {}) {
    return `[${new Date().toISOString()}] [${this.workerName}] [${level}] ${msg} ${Object.keys(data).length ? JSON.stringify(data) : ""}`;
  }
  info(msg, data = {}) { console.log(this.#formatMsg("INFO", msg, data)); }
  warn(msg, data = {}) { console.warn(this.#formatMsg("WARN", msg, data)); }
  error(msg, data = {}) { console.error(this.#formatMsg("ERROR", msg, data)); }
  debug(msg, data = {}) { console.debug(this.#formatMsg("DEBUG", msg, data)); }
}