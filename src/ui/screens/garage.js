// Garage: twelve cars, their numbers, and paint and rims for each of them. Every step is applied to the live car at once.
import { h, points, dec } from '../dom.js';
import { t } from '../lang.js';
import { CARS, barsOf, carOf, lookOf, paintsOf, rimsOf } from '../data.js';
import { hints } from '../widgets.js';

/** Side view of a car in its own colours, all to the same scale. */
const drawing = ({ shape: s }) => `<svg viewBox="-292 -146 554 149" aria-hidden="true" focusable="false"><path class="c-body" d="${s.body}"/><path class="c-glass" d="${s.glass}"/>` +
  s.wheels.map(([x, y, r]) => `<circle class="c-tyre" cx="${x}" cy="${y}" r="${r}"/><circle class="c-rim" cx="${x}" cy="${y}" r="${(r * 0.62).toFixed(1)}"/>`).join('') + '</svg>';

export function garage(ctx) {
  const g = ctx.garage(), mph = ctx.settings.units === 'mph', german = ctx.settings.language === 'de';
  const save = changed => { ctx.store.set('garage', { car: g.car, looks: g.looks }); ctx.emit('garage', { car: g.car, looks: g.looks, changed }); };

  // Name and numbers. The bars compare with the best of the garage.
  const name = h('h1'), meaning = h('p.sub'), about = h('p.about');
  const row = (label, value, bar) => { const num = h('dd'), fill = h('i'); return { el: h('div', {}, h('dt', {}, label), num, h('span.gauge', {}, fill)), show: c => { num.textContent = value(c.facts); fill.style.transform = `scaleX(${bar(barsOf(c)).toFixed(3)})`; } }; };
  const fact = (label, value) => { const dd = h('dd'); return { el: h('div', {}, h('dt', {}, label), dd), show: c => { dd.textContent = value(c); } }; };
  const rows = [
    row('Top speed', f => (mph ? Math.round(f.top / 1.609344) + ' mph' : f.top + ' km/h'), b => b.top), row(mph ? '0 to 62 mph' : '0 to 100 km/h', f => dec(f.to100) + ' s', b => b.quick),
    row('Power', f => (german ? points(f.kw * 1.35962) + ' PS' : points(f.hp) + ' hp'), b => b.power), row('Grip in bends', f => dec(f.grip, 2) + ' g', b => b.grip),
  ], facts = [fact('Torque', c => points(c.facts.nm) + ' Nm'), fact('Weight', c => points(c.facts.kg) + ' kg'), fact('Engine', c => t(c.engine)), fact('Driven wheels', c => t(c.drive))];

  function shelf(title, listOf, key) {
    const label = h('b'), line = h('span.line'), chips = h('div.chips');
    function pick(c, first) {
      label.textContent = t(c.name); line.textContent = t(c.text || '');
      for (const e of chips.children) e.setAttribute('aria-checked', e.dataset.id === c.id);
      if (first || lookOf(g)[key].id === c.id) return;
      const look = lookOf(g); g.looks[g.car] = { paint: look.paint.id, rim: look.rim.id, [key]: c.id };
      colour(g.car); save(key);
    }
    const show = () => {
      const all = listOf(g.car); chips.dataset.n = all.length;
      chips.replaceChildren(...all.map(c => { const el = h('button.chip', { type: 'button', role: 'radio', 'data-f': true, 'data-noh': true, 'data-group': key, 'data-id': c.id, 'aria-label': c.name, style: `--c:${c.srgb};--f:${c.flake || c.srgb}`, onclick: () => pick(c) }, h('i')); el._focus = () => pick(c); return el; }));
      pick(lookOf(g)[key], true);
    };
    return { el: h('div.shelf', { role: 'radiogroup', 'aria-label': title }, h('p.pick', {}, h('span', {}, title), label, line), chips), show };
  }
  const shelves = [shelf('Paint', paintsOf, 'paint'), shelf('Rims', rimsOf, 'rim')];

  const tiles = CARS.map(c => { const el = h('button.car', { type: 'button', role: 'radio', 'data-f': true, 'data-noh': true, 'data-group': 'car', 'data-id': c.id, 'aria-label': c.name, onclick: () => take(c) }, h('span.shape', { html: drawing(c) }), h('span.name', {}, c.name)); el._focus = () => take(c); return el; });
  const colour = id => { const { paint, rim } = lookOf(g, id), s = tiles[CARS.findIndex(c => c.id === id)].style; s.setProperty('--c', paint.srgb); s.setProperty('--r', rim.srgb); };
  function show(c) {
    name.textContent = c.name; meaning.textContent = t(c.meaning); about.textContent = t(c.text); for (const r of [...rows, ...facts]) r.show(c);
    tiles.forEach(e => e.setAttribute('aria-checked', e.dataset.id === c.id)); for (const s of shelves) s.show();
  }
  function take(c) { if (c.id === g.car) return; g.car = c.id; show(c); save('car'); }
  CARS.forEach(c => colour(c.id)); show(carOf(g.car));

  const el = h('section.screen.s-garage', { 'aria-label': 'Garage' },
    h('header', {}, name, meaning, about, h('dl.sheet', {}, rows.map(r => r.el)), h('dl.facts', {}, facts.map(f => f.el))),
    h('div.bench', {}, h('div.shelves', {}, shelves.map(s => s.el)), h('div.cars', { role: 'radiogroup', 'aria-label': 'Cars' }, tiles)), hints(['tabs', 'Car'], ['change', 'Choose'], ['back', 'Done']));
  const at = () => CARS.findIndex(c => c.id === g.car);
  return {
    el, first: tiles[at()], back: () => ctx.go('menu', { focus: 4 }),
    /** Q and E or the shoulder buttons go through the cars from every row. */
    tab(d) { const i = (at() + d + CARS.length) % CARS.length; if (document.activeElement?.dataset.group === 'car') tiles[i].focus({ preventScroll: true }); else take(CARS[i]); tiles[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); return true; },
  };
}
