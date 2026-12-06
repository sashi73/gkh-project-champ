// 🏢 Environments (EPSU): an Environment Program Super User works in an environment of their own, cut off from everything else.
// The environment a request runs in is set once, at the start of the request (admin.mjs, planai-background.mjs), from who is
// signed in: an EPSU and the logins they make always run in theirs; the super user runs in the one picked in the switcher.
// Every store read and write goes to that environment's own stores (storage.mjs), files to its own folder (r2.mjs), so
// no screen, report, Ask AI or Champ answer can reach another environment's data, whatever the code above asks for.
import { AsyncLocalStorage } from 'node:async_hooks';
export const ENV = new AsyncLocalStorage();
export const envNow = () => ENV.getStore() || '';
export const runIn = (env, fn) => ENV.run(String(env || ''), fn);
export const ENV_ID = /^E-\d{3,5}$/;
// 🕶 the super user working inside an environment leaves no trace in its activity log: what they do there is written to GKH's own log instead
export const STEALTH = new AsyncLocalStorage();
export const quiet = () => !!STEALTH.getStore();
export const runQuiet = (on, fn) => STEALTH.run(!!on, fn);
