/* Hero card: optional sleep score + phone battery under each person. node test/people.test.cjs (needs jsdom on NODE_PATH). Synthetic data only. */
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

let passed = 0, failed = 0;
const ok = (c, m) => { if (c) passed++; else { failed++; console.log('  FAIL', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only', pretendToBeVisual: true });
const w = dom.window;
w.eval(fs.readFileSync(path.join(__dirname, '..', 'glasshouse-hero-card.js'), 'utf8'));

const t0 = new Date(Date.now() - 3600e3).toISOString();
const S = (state, name) => ({ state, attributes: { friendly_name: name }, last_changed: t0, last_updated: t0 });
const states = {
  'person.alex': S('home', 'Alex Example'), 'person.sam': S('not_home', 'Sam Example'), 'person.kim': S('home', 'Kim Example'),
  'sensor.alex_sleep': S('80', 'Alex sleep'), 'sensor.alex_batt': S('50', 'Alex battery'), 'sensor.alex_bs': S('Not Charging', 'Alex state'),
  'sensor.sam_sleep': S('70', 'Sam sleep'), 'sensor.sam_batt': S('25', 'Sam battery'), 'sensor.sam_bs': S('Charging', 'Sam state'),
  'sensor.kim_sleep': S('unknown', 'Kim sleep'), 'sensor.kim_batt': S('97', 'Kim battery'),
};
const mk = () => ({ states, callService: () => Promise.resolve(), formatEntityState: (st) => st.state,
  locale: { language: 'en' }, config: {}, user: { name: 'Test' } });

const el = w.document.createElement('glasshouse-hero-card');
el.setConfig({ people: [
  { entity: 'person.alex', sleep: 'sensor.alex_sleep', battery: 'sensor.alex_batt', battery_state: 'sensor.alex_bs' },
  { entity: 'person.sam', sleep: 'sensor.sam_sleep', battery: 'sensor.sam_batt', battery_state: 'sensor.sam_bs' },
  { entity: 'person.kim', sleep: 'sensor.kim_sleep', battery: 'sensor.kim_batt' },
  'person.alex',
] });
w.document.body.append(el);
el.hass = mk();
const root = el.shadowRoot;
const people = () => [...root.querySelectorAll('.person')];
const meta = (i) => people()[i].querySelector('.pmeta');
const txt = (n) => (n ? [...n.querySelectorAll('.pm')].map((x) => x.textContent.trim()).join(' ') : null);
const col = (n) => n && n.getAttribute('style');
const icon = (n) => n && n.querySelector('ha-icon').getAttribute('icon');

eq(people().length, 4, 'four people');
eq(txt(meta(0)), '80 50%', 'sleep and battery shown');
eq(col(meta(0).querySelector('.sleep')), '--c:var(--gh-ok)', 'sleep 80 is green');
eq(col(meta(0).querySelector('.batt')), '--c:var(--gh-warn)', 'battery 50 is amber');
eq(icon(meta(0).querySelector('.batt')), 'mdi:battery-50', 'battery icon follows the level');
eq(icon(meta(0).querySelector('.sleep')), 'mdi:power-sleep', 'sleep icon');

eq(col(meta(1).querySelector('.sleep')), '--c:var(--gh-warn)', 'sleep 70 is amber');
eq(col(meta(1).querySelector('.batt')), '--c:var(--gh-alert)', 'battery 25 is red');
eq(icon(meta(1).querySelector('.batt')), 'mdi:battery-charging-30', 'charging icon');
ok(meta(1).querySelector('.batt').classList.contains('charging'), 'charging class');

eq(meta(2).querySelector('.sleep'), null, 'unknown sleep score is left out');
eq(txt(meta(2)), '97%', 'battery still shown');
eq(icon(meta(2).querySelector('.batt')), 'mdi:battery', '97 rounds to a full battery icon');

eq(meta(3), null, 'a person without extras has no meta line');

states['sensor.alex_batt'] = S('12', 'Alex battery');
el.hass = mk();
eq(txt(meta(0)), '80 12%', 'battery change re-renders');
eq(col(meta(0).querySelector('.batt')), '--c:var(--gh-alert)', 'now red');

let threw = false;
try { w.document.createElement('glasshouse-hero-card').setConfig({ people: [{ entity: 'person.alex', sleep: 'not an id' }] }); } catch (e) { threw = true; }
ok(threw, 'bad sleep id is rejected');

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
