// One logger for the whole app. Add a sink (e.g. New Relic) with logger.addSink(fn); each sink gets (event, props, meta).
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfoB3fOq4mCrhJ7eozXx4bSv1l-no4Q1prg4r0wuOnhclYmew/formResponse';
const FIELDS = { event: 1464301719, query: 887442361, results: 1329830302, where: 1741740991, data: 217860529, session: 812319586 };

export function consoleSink(event, props) {
  console.info('[log]', event, props);
}

export function googleFormSink(event, { query = '', results = '', where = '', ...rest }, { session }) {
  const body = new URLSearchParams();
  const vals = { event, query, results, where, data: JSON.stringify(rest), session };
  for (const k in FIELDS) body.append('entry.' + FIELDS[k], String(vals[k] ?? ''));
  fetch(FORM, { method: 'POST', mode: 'no-cors', body, keepalive: true }).catch(() => {});
}

export class Logger {
  constructor(sinks = []) {
    this.sinks = sinks;
    this.session = Math.random().toString(36).slice(2, 10);
  }
  addSink(fn) {
    this.sinks.push(fn);
  }
  event(name, props = {}) {
    const meta = { session: this.session, time: new Date().toISOString(), url: location.pathname };
    for (const s of this.sinks) {
      try {
        s(name, props, meta);
      } catch (e) {
        console.warn('log sink failed', e);
      }
    }
  }
}

const local = /^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname) || new URLSearchParams(location.search).has('capture');
export const logger = new Logger(local ? [consoleSink] : [consoleSink, googleFormSink]);
