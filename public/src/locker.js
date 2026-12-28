// The locker room: try things on, buy them, change size and colours.
import * as THREE from 'three';
import { SLOTS, COLOURS, item, gear } from './look.js';
import { TROPHIES } from './club.js';
import { FOES } from './foes.js';
import { parts, heroCast, SPARKS } from './wardrobe.js';
import { Fighter } from './fighter.js';
import { ICON, coin } from './icons.js';
import * as RULES from './sim.js';
const GEAR = ['gloves', 'kit'], STATS = [['acc', 'Accuracy'], ['speed', 'Speed']]; // what helps in a fight comes first and looks different from what is only for show
const SHORT = { sparks: 'Sparks', dance: 'Dances' }, TABS = [...GEAR, 'body', ...Object.keys(SLOTS).filter(k => !GEAR.includes(k))].map(k => [k, k === 'body' ? 'Body' : SHORT[k] || SLOTS[k].title]);
const HONEST = { gloves: 'With breath left, all gloves are equal. Better ones only help when you are <b>TIRED</b>.', kit: 'Take one along to every fight. It helps when you get <b>TIRED</b>, never with how hard you hit.' };
const pips = (n, name, was = n) => `<i class="pips" role="img" aria-label="${name} ${n} of 4">${[1, 2, 3, 4].map(k => `<u class="${k <= n ? k > was ? 'more' : 'full' : k <= was ? 'less' : ''}"></u>`).join('')}</i>`;
const PAINTS = { body: [['skin', 'Skin'], ['shorts', 'Shorts'], ['shoes', 'Boots']], hair: [['hairCol']], hat: [['hatCol']], top: [['topCol']], gloves: [['gloveCol']], back: [['backCol']] };
const VIEW = { body: [3.9, .62, 0], hair: [2.7, 1, .3], hat: [2.9, 1.08, .3], face: [2.5, .95, 0], top: [3.2, .62, .2], gloves: [3.4, .56, 0], back: [3.3, .7, Math.PI - .45], kit: [3.3, .5, .5 - Math.PI], sparks: [3.9, .7, 0], dance: [4.3, .72, 0] }; // how near, how high, turned how far

export class Locker {
  constructor(g) { this.g = g; this.tab = 'gloves'; this.try = {}; this.was = null; this.told = new Set(); this.queue = []; this.pics = new Map(); this.yaw = 0; this.t = 0; }
  get look() { return { ...this.g.club.look, ...this.try }; }
  open(back) { // straight to what is new, the first time it is
    const { club, ui } = this.g, news = [...club.fresh].filter(f => !this.told.has(f) && SLOTS[f.split(':')[0]]); this.back = back; this.try = {}; this.was = null; this.fresh = true; if (news.length) this.tab = news[0].split(':')[0]; news.forEach(f => this.told.add(f)); this.draw(); this.turnTo();
    const shelf = ui.querySelector('.shelf'), tile = news.length && shelf.querySelector(`[data-i="${news[0].split(':')[1]}"]`); if (tile) shelf.scrollTop = tile.getBoundingClientRect().top - shelf.getBoundingClientRect().top - 30;
  }
  close() { this.try = {}; this.queue = []; this.g.dress(); this.g.leave(this.back); }
  turnTo() { this.yaw = VIEW[this.tab][2]; this.t = 0; }
  get shot() { const [d, y] = VIEW[this.tab], k = (this.look.height - .5); return { d: d + Math.max(0, k) * .5, y: y * (1 + k * .55) }; }
  // ---- the page
  draw(keep) {
    const { ui, show, club } = this.g, grid = keep && ui.querySelector('.shelf')?.scrollTop, bar = ui.querySelector('.tabbar')?.scrollLeft || 0, l = this.look, tab = this.tab; if (tab === 'kit' && !club.known.has('tab:kit')) { club.known.add('tab:kit'); club.save(); } // the dot on a new tab stays until it has been opened
    const swatch = (PAINTS[tab] || []).map(([k, n]) => `<div class="paints">${n ? `<small>${n}</small>` : ''}${COLOURS[k].map(c => `<button data-c="${k}" data-v="${c}" style="--c:${c}" class="${l[k] === c ? 'on' : ''}" aria-label="${n || 'Colour'} ${c}"></button>`).join('')}</div>`).join('');
    const size = (k, n, a, b) => `<label class="size"><span>${n}</span><small>${a}</small><input type="range" min="0" max="1" step=".05" value="${l[k]}" data-z="${k}"><small>${b}</small></label>`;
    show(`<div class="bar"><button class="ico" id="back" aria-label="Back">${ICON.back}</button><span class="chip" id="purse">${coin}${club.coins.toLocaleString('en-US')}</span></div><div class="side"><button class="ico" id="dice" aria-label="Surprise me">${ICON.dice}</button><button class="ico" id="snap" aria-label="Take a photo">${ICON.camera}</button></div><div class="deal" id="deal"></div>
      <div class="closet"><div class="tabbar">${TABS.map(([k, n]) => `<button data-t="${k}" class="${GEAR.includes(k) ? 'gear' : ''}${k === tab ? ' on' : ''}">${n}${[...club.fresh].some(f => f.startsWith(k + ':')) || k === 'kit' && !club.known.has('tab:kit') ? '<i></i>' : ''}</button>`).join('')}</div>${swatch}
      ${tab === 'body' ? `<div class="shelf plain">${size('height', 'Height', 'Short', 'Tall')}${size('build', 'Build', 'Slim', 'Wide')}<p class="note">Size and clothes never change a fight. Only gloves and corner kit do, and only when you get tired.</p></div>` : `<div class="shelf${GEAR.includes(tab) ? ' cards ' + tab : ''}">${HONEST[tab] ? `<p class="honest">${HONEST[tab]}</p>` : ''}${SLOTS[tab].items.map(i => this.tile(tab, i, l[tab] === i.id)).join('')}</div>`}</div>`, 'live locker' + (this.fresh ? ' opening' : '')); this.fresh = false;
    if (grid) ui.querySelector('.shelf').scrollTop = grid; const tabs = ui.querySelector('.tabbar'), cur = tabs.querySelector('.on'); tabs.scrollLeft = bar; if (!keep) tabs.scrollTo({ left: cur.offsetLeft - (tabs.clientWidth - cur.offsetWidth) / 2, behavior: bar || cur.offsetLeft > tabs.clientWidth ? 'smooth' : 'auto' }); // always in the middle, so that the tabs on both sides of it can be seen
    const tap = (q, f) => ui.querySelectorAll(q).forEach(b => b.onclick = () => { this.g.sfx('ui'); f(b); });
    tap('#back', () => this.close()); tap('#dice', () => { const { gloves, kit, ...rest } = club.random(); this.try = {}; club.wear(rest); /* new clothes and colours, but never other gloves or kit behind his back */ this.g.sfx('buff'); this.changed(true); }); tap('#snap', () => this.g.photo());
    tap('[data-t]', b => { this.tab = b.dataset.t; this.try = {}; this.was = null; this.changed(); this.turnTo(); }); tap('[data-c]', b => this.pick({ [b.dataset.c]: b.dataset.v })); tap('[data-i]', b => this.pick({ [tab]: b.dataset.i }));
    ui.querySelectorAll('[data-z]').forEach(r => r.oninput = () => { this.g.club.wear({ [r.dataset.z]: +r.value }); this.g.dress(this.look, true); }); this.deal(); this.queue = [...ui.querySelectorAll('canvas[data-p]')].filter(c => !this.paste(c));
  }
  tile(slot, i, on) {
    const { club } = this.g, has = club.has(slot, i.id), tag = has ? '' : i.cost ? `<em class="${club.coins >= i.cost ? '' : 'far'}">${coin}${i.cost}</em>` : `<em class="lock">${ICON.lock}</em>`;
    const open = `<button class="tile${on ? ' on' : ''}${has ? '' : ' shut'}${GEAR.includes(slot) ? ' card' : ''}" data-i="${i.id}"><canvas width="128" height="128" data-p="${i.id}"></canvas>`, news = club.fresh.has(slot + ':' + i.id) ? '<b>NEW</b>' : '';
    if (slot === 'gloves') return `${open}<div><span>${i.name}</span>${STATS.map(([k, n]) => `<small>${ICON[k]}${pips(i[k], n)}</small>`).join('')}${tag || '<em></em>'}</div>${news}</button>`;
    if (slot === 'kit') return `${open}<div><span>${i.name}</span><small>${i.does || 'Just you and your two fists'}</small></div>${tag}${news}</button>`;
    return `${open}<span>${i.name}</span>${tag}${news}</button>`;
  }
  pick(change) { // his already: wear it. Not yet: just try it on
    const [k, v] = Object.entries(change)[0], { club } = this.g, had = club.look[k]; if (club.wear({ ...change })) { delete this.try[k]; if (k === 'gloves' && had !== v) this.was = had; } else this.try[k] = v; this.changed(true); if (k === 'sparks') this.g.burst(); if (k === 'dance') this.t = 0;
  }
  changed(bounce) { this.g.dress(this.look); if (bounce) this.g.bounce(); this.draw(bounce); }
  deal() { // what it takes to own the thing he is trying on, and for gloves how good they are next to the ones he has
    const box = this.g.ui.querySelector('#deal'), slot = this.tab, id = this.try[slot], { club } = this.g, i = id && item(slot, id), T = i?.trophy && TROPHIES.find(t => t.id === i.trophy), far = (at, need) => `<i class="far"><u style="width:${Math.min(1, at / need) * 100}%"></u></i>`, num = n => n.toLocaleString('en-US');
    const act = !i ? '' : i.cost && club.coins >= i.cost ? `<button class="btn main" id="buy">BUY ${coin}${i.cost}</button>` : i.cost ? `<p>${num(i.cost - club.coins)} more coins${slot === 'gloves' ? '' : ' needed'}${far(club.coins, i.cost)}</p>` : i.foe ? `<p>Beat ${FOES[i.foe].title} in the Title Ladder</p>` : `<p>${T.text} <small>${num(Math.min(T.need, club.total(T.key)))} of ${num(T.need)}</small>${far(club.total(T.key), T.need)}</p>`;
    if (slot !== 'gloves') box.innerHTML = act; else { const now = item(slot, this.look.gloves), old = item(slot, i ? club.look.gloves : this.was || now.id), r = RULES.gearOf?.(gear(this.look)), pct = v => Math.round(v * 100) + '%';
      box.innerHTML = `<div class="spec"><h4>${now.name} <small>${old === now ? 'You wear these' : 'vs ' + old.name}</small></h4><div class="nums">${STATS.map(([k, n]) => { const d = now[k] - old[k]; return `<div>${ICON[k]}<span>${n}</span>${pips(now[k], n, old[k])}<em class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${old === now ? '' : d > 0 ? '+' + d : d < 0 ? '&minus;' + -d : '='}</em></div>`; }).join('')}</div>${act}${r ? `<small class="empty">Out of breath: ${pct(r.wide)} miss, ${pct(r.slow)} slower</small>` : ''}</div>`; }
    const buy = box.querySelector('#buy'); if (buy) buy.onclick = () => { const had = club.look.gloves; if (!club.buy(slot, id)) return; club.wear({ [slot]: id }); if (slot === 'gloves') this.was = had; this.try = {}; this.g.sfx('buff'); this.g.burst(); this.changed(true); };
  }
  // ---- every frame
  step(dt) { const me = this.g.me(), k = this.tab; this.t += dt; me.face = Math.PI + this.yaw; me.show(k === 'dance' ? this.look.dance : k === 'gloves' ? 'hands' : k === 'kit' ? 'idle' /* arms up, so that they do not hide his belt */ : 'stand', this.t % 6, dt, { out: k === 'dance' ? Math.min(1, (this.t % 6) / .25, (6 - this.t % 6) / .3) : 1, mood: k === 'gloves' ? 'calm' : undefined }); for (let n = 0; n < 2 && this.queue.length; n++) this.paint(this.queue.shift()); }
  // ---- small pictures of each thing, drawn with the game's own renderer in a corner of the screen just before the real picture
  key(id) { const l = this.g.club.look, s = this.tab; return [s, id, ...({ hair: [l.skin, l.hairCol], hat: [l.skin, l.hairCol, l.hatCol, l.hair], face: [l.skin, l.hairCol, l.hair], top: [l.topCol, l.shorts], gloves: [l.gloveCol], back: [l.backCol, l.topCol, l.shorts], dance: [JSON.stringify(l)] }[s] || [])].join(); }
  paste(c) { const p = this.pics.get(this.key(c.dataset.p)); if (p) c.getContext('2d').drawImage(p, 0, 0); return !!p; }
  paint(c) {
    if (!c.isConnected || this.paste(c)) return; const s = this.tab, id = c.dataset.p, l = { ...this.g.club.look, height: .5, build: .4, [s]: id }, gl = this.g.gl;
    if (!this.set) { this.set = new THREE.Scene(); this.set.background = new THREE.Color('#6a3f9c'); this.set.add(new THREE.HemisphereLight('#fff1dc', '#7d4bb0', 1.9)); const d = new THREE.DirectionalLight('#fff', 2.1); d.position.set(-2.5, 6, 5); this.set.add(d); this.eye = new THREE.PerspectiveCamera(26, 1, .1, 20); }
    let o, y = 0, d = 3, turn = .35; const eye = this.eye;
    if (['hair', 'hat', 'face'].includes(s)) { if (s !== 'hat') l.hat = 'none'; if (s === 'hair') l.face = 'none'; o = parts.head(l); o.add(o.faces.calm); y = s === 'face' ? .04 : .2; d = s === 'face' ? 1.75 : 2.75; if (s === 'hair') { const t = parts.tail(l); if (t) { t.position.set(0, .1, -.31); t.rotation.x = -.5; o.add(t); turn = .95; } } }
    else if (s === 'top' || s === 'back') { if (s === 'top') l.back = 'none'; o = parts.torso(l); d = s === 'top' ? 1.75 : 2.3; turn = s === 'top' ? .35 : Math.PI - .5; if (s === 'back') y = id === 'cape' ? -.1 : .02; if (id === 'dino') turn = 1.1; }
    else if (s === 'gloves') { o = parts.glove(l)(1); d = 1.45; turn = -.55; }
    else if (s === 'kit') { o = parts.kit(id); d = 1.35; turn = .35; }
    else if (s === 'sparks') { const [make, tint] = SPARKS[id], q = tint || ['#ffd23f', '#ff4b4b', '#3ddbb4']; o = new THREE.Group(); [[0, .02, 1.6], [-.17, .15, 1], [.18, .12, 1.1], [-.14, -.16, 1.1], [.16, -.15, .95]].forEach(([x, z, k], i) => { const m = new THREE.Mesh(make(), new THREE.MeshBasicMaterial({ color: q[i % q.length] })); m.position.set(x, z, 0); m.scale.setScalar(k * (id === 'confetti' ? 1.4 : 1)); o.add(m); }); turn = 0; d = 1.35; }
    else { const f = new Fighter(heroCast(l), 0, -1); f.root.rotation.y = f.face = Math.PI; for (let i = 0; i < 40; i++) f.show(id, { hop: .1, flex: .1, break: .7, floss: .05, moon: .2 }[id] ?? .3, 1 / 60); for (let i = 0; i < 9; i++) f.show(id, ({ hop: .1, flex: .1, break: .7, floss: .05, moon: .2 }[id] ?? .3) + i / 60, 1 / 60); o = f.root; o.position.y = 0; y = .75; d = 4.1; turn = Math.PI; }
    o.rotation.y = turn; this.set.add(o); eye.position.set(0, y + d * .12, d); eye.lookAt(0, y, 0); const r = gl.getPixelRatio(), W = gl.domElement, px = Math.min(128, W.width, W.height); gl.setViewport(0, 0, px / r, px / r); gl.setScissor(0, 0, px / r, px / r); gl.setScissorTest(true); gl.render(this.set, eye); gl.setScissorTest(false); gl.setViewport(0, 0, W.width / r, W.height / r); this.set.remove(o);
    const pic = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }); pic.getContext('2d').drawImage(W, 0, W.height - px, px, px, 0, 0, 128, 128); if (this.pics.size > 160) this.pics.clear(); this.pics.set(this.key(id), pic); scrap(o); this.paste(c);
  }
}
export function scrap(o) { o.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); }
