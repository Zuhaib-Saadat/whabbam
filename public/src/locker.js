// The locker room: try things on, buy them, change size and colours.
import * as THREE from 'three';
import { SLOTS, COLOURS, item } from './look.js';
import { TROPHIES } from './club.js';
import { FOES } from './foes.js';
import { parts, heroCast, SPARKS } from './wardrobe.js';
import { Fighter } from './fighter.js';
import { ICON, coin } from './icons.js';
const TABS = [['body', 'Body'], ...Object.entries(SLOTS).map(([k, s]) => [k, s.title === 'Hit sparks' ? 'Sparks' : s.title === 'Victory dance' ? 'Dances' : s.title])];
const PAINTS = { body: [['skin', 'Skin'], ['shorts', 'Shorts'], ['shoes', 'Boots']], hair: [['hairCol']], hat: [['hatCol']], top: [['topCol']], gloves: [['gloveCol']], back: [['backCol']] };
const VIEW = { body: [3.9, .62, 0], hair: [2.7, 1, .3], hat: [2.9, 1.08, .3], face: [2.5, .95, 0], top: [3.2, .62, .2], gloves: [3.2, .75, 0], back: [3.3, .7, Math.PI - .45], kit: [3.2, .7, 0], sparks: [3.9, .7, 0], dance: [4.3, .72, 0] }; // how near, how high, turned how far

export class Locker {
  constructor(g) { this.g = g; this.tab = 'hat'; this.try = {}; this.queue = []; this.pics = new Map(); this.yaw = 0; this.t = 0; }
  get look() { return { ...this.g.club.look, ...this.try }; }
  open(back) { this.back = back; this.try = {}; this.fresh = true; this.draw(); this.turnTo(); }
  close() { this.try = {}; this.queue = []; this.g.dress(); this.g.leave(this.back); }
  turnTo() { this.yaw = VIEW[this.tab][2]; this.t = 0; }
  get shot() { const [d, y] = VIEW[this.tab], k = (this.look.height - .5); return { d: d + Math.max(0, k) * .5, y: y * (1 + k * .55) }; }
  // ---- the page
  draw(keep) {
    const { ui, show, club } = this.g, grid = keep && ui.querySelector('.shelf')?.scrollTop, bar = ui.querySelector('.tabbar')?.scrollLeft || 0, l = this.look, tab = this.tab;
    const swatch = (PAINTS[tab] || []).map(([k, n]) => `<div class="paints">${n ? `<small>${n}</small>` : ''}${COLOURS[k].map(c => `<button data-c="${k}" data-v="${c}" style="--c:${c}" class="${l[k] === c ? 'on' : ''}" aria-label="${n || 'Colour'} ${c}"></button>`).join('')}</div>`).join('');
    const size = (k, n, a, b) => `<label class="size"><span>${n}</span><small>${a}</small><input type="range" min="0" max="1" step=".05" value="${l[k]}" data-z="${k}"><small>${b}</small></label>`;
    show(`<div class="bar"><button class="ico" id="back" aria-label="Back">${ICON.back}</button><span class="chip" id="purse">${coin}${club.coins.toLocaleString('en-US')}</span></div><div class="side"><button class="ico" id="dice" aria-label="Surprise me">${ICON.dice}</button><button class="ico" id="snap" aria-label="Take a photo">${ICON.camera}</button></div><div class="deal" id="deal"></div>
      <div class="closet"><div class="tabbar">${TABS.map(([k, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}${k !== 'body' && [...club.fresh].some(f => f.startsWith(k + ':')) ? '<i></i>' : ''}</button>`).join('')}</div>${swatch}
      ${tab === 'body' ? `<div class="shelf plain">${size('height', 'Height', 'Short', 'Tall')}${size('build', 'Build', 'Slim', 'Wide')}<p class="note">Size is only for looks. Every boxer fights the same.</p></div>` : `<div class="shelf">${SLOTS[tab].items.map(i => this.tile(tab, i, l[tab] === i.id)).join('')}</div>`}</div>`, 'live locker' + (this.fresh ? ' opening' : '')); this.fresh = false;
    if (grid) ui.querySelector('.shelf').scrollTop = grid; const tabs = ui.querySelector('.tabbar'); tabs.scrollLeft = bar; const cur = tabs.querySelector('.on'); if (cur && (cur.offsetLeft < tabs.scrollLeft || cur.offsetLeft + cur.offsetWidth > tabs.scrollLeft + tabs.clientWidth)) tabs.scrollLeft = cur.offsetLeft - 60;
    const tap = (q, f) => ui.querySelectorAll(q).forEach(b => b.onclick = () => { this.g.sfx('ui'); f(b); });
    tap('#back', () => this.close()); tap('#dice', () => { this.try = {}; this.g.club.wear(this.g.club.random()); this.g.sfx('buff'); this.changed(true); }); tap('#snap', () => this.g.photo());
    tap('[data-t]', b => { this.tab = b.dataset.t; this.try = {}; this.changed(); this.turnTo(); }); tap('[data-c]', b => this.pick({ [b.dataset.c]: b.dataset.v })); tap('[data-i]', b => this.pick({ [tab]: b.dataset.i }));
    ui.querySelectorAll('[data-z]').forEach(r => r.oninput = () => { this.g.club.wear({ [r.dataset.z]: +r.value }); this.g.dress(this.look, true); }); this.deal(); this.queue = [...ui.querySelectorAll('canvas[data-p]')].filter(c => !this.paste(c));
  }
  tile(slot, i, on) {
    const { club } = this.g, has = club.has(slot, i.id), tag = has ? '' : i.cost ? `<em class="${club.coins >= i.cost ? '' : 'far'}">${coin}${i.cost}</em>` : `<em class="lock">${ICON.lock}</em>`;
    return `<button class="tile${on ? ' on' : ''}${has ? '' : ' shut'}" data-i="${i.id}"><canvas width="128" height="128" data-p="${i.id}"></canvas><span>${i.name}</span>${tag}${club.fresh.has(slot + ':' + i.id) ? '<b>NEW</b>' : ''}</button>`;
  }
  pick(change) { // his already: wear it. Not yet: just try it on
    const [k, v] = Object.entries(change)[0]; if (this.g.club.wear({ ...change })) delete this.try[k]; else this.try[k] = v; this.changed(true); if (k === 'sparks') this.g.burst(); if (k === 'dance') this.t = 0;
  }
  changed(bounce) { this.g.dress(this.look); if (bounce) this.g.bounce(); this.draw(bounce); }
  deal() { // what it takes to own the thing he is trying on
    const box = this.g.ui.querySelector('#deal'), id = this.try[this.tab], { club } = this.g; if (!id) { box.innerHTML = ''; return; } const i = item(this.tab, id), T = i.trophy && TROPHIES.find(t => t.id === i.trophy);
    if (i.cost && club.coins >= i.cost) { box.innerHTML = `<button class="btn main" id="buy">BUY ${coin}${i.cost}</button>`; box.firstChild.onclick = () => { if (!club.buy(this.tab, id)) return; club.wear({ [this.tab]: id }); this.try = {}; this.g.sfx('buff'); this.g.burst(); this.changed(true); }; }
    else box.innerHTML = `<p>${i.cost ? `${i.cost - club.coins} more coins needed` : i.foe ? `Beat ${FOES[i.foe].title} in the Title Ladder` : `${T.text} <small>(${Math.min(T.need, club.total(T.key)).toLocaleString('en-US')} of ${T.need.toLocaleString('en-US')})</small>`}</p>`;
  }
  // ---- every frame
  step(dt) { const me = this.g.me(), k = this.tab; this.t += dt; me.face = Math.PI + this.yaw; me.show(k === 'dance' ? this.look.dance : k === 'gloves' ? 'hands' : 'stand', this.t % 6, dt, { out: k === 'dance' ? Math.min(1, (this.t % 6) / .25, (6 - this.t % 6) / .3) : 1, mood: k === 'gloves' ? 'calm' : undefined }); for (let n = 0; n < 2 && this.queue.length; n++) this.paint(this.queue.shift()); }
  // ---- small pictures of each thing, drawn with the game's own renderer in a corner of the screen just before the real picture
  key(id) { const l = this.g.club.look, s = this.tab; return [s, id, ...({ hair: [l.skin, l.hairCol], hat: [l.skin, l.hairCol, l.hatCol, l.hair], face: [l.skin, l.hairCol, l.hair], top: [l.topCol, l.shorts], gloves: [l.gloveCol], back: [l.backCol, l.topCol, l.shorts], dance: [JSON.stringify(l)] }[s] || [])].join(); }
  paste(c) { const p = this.pics.get(this.key(c.dataset.p)); if (p) c.getContext('2d').drawImage(p, 0, 0); return !!p; }
  paint(c) {
    if (!c.isConnected || this.paste(c) || this.tab === 'kit' /* not drawn yet */) return; const s = this.tab, id = c.dataset.p, l = { ...this.g.club.look, height: .5, build: .4, [s]: id }, gl = this.g.gl;
    if (!this.set) { this.set = new THREE.Scene(); this.set.background = new THREE.Color('#6a3f9c'); this.set.add(new THREE.HemisphereLight('#fff1dc', '#7d4bb0', 1.9)); const d = new THREE.DirectionalLight('#fff', 2.1); d.position.set(-2.5, 6, 5); this.set.add(d); this.eye = new THREE.PerspectiveCamera(26, 1, .1, 20); }
    let o, y = 0, d = 3, turn = .35; const eye = this.eye;
    if (['hair', 'hat', 'face'].includes(s)) { if (s !== 'hat') l.hat = 'none'; if (s === 'hair') l.face = 'none'; o = parts.head(l); o.add(o.faces.calm); y = s === 'face' ? .04 : .2; d = s === 'face' ? 1.75 : 2.75; if (s === 'hair') { const t = parts.tail(l); if (t) { t.position.set(0, .1, -.31); t.rotation.x = -.5; o.add(t); turn = .95; } } }
    else if (s === 'top' || s === 'back') { if (s === 'top') l.back = 'none'; o = parts.torso(l); d = s === 'top' ? 1.75 : 2.3; turn = s === 'top' ? .35 : Math.PI - .5; if (s === 'back') y = id === 'cape' ? -.1 : .02; if (id === 'dino') turn = 1.1; }
    else if (s === 'gloves') { o = parts.glove(l)(1); d = 1.45; turn = -.55; }
    else if (s === 'sparks') { const [make, tint] = SPARKS[id], q = tint || ['#ffd23f', '#ff4b4b', '#3ddbb4']; o = new THREE.Group(); [[0, .02, 1.6], [-.17, .15, 1], [.18, .12, 1.1], [-.14, -.16, 1.1], [.16, -.15, .95]].forEach(([x, z, k], i) => { const m = new THREE.Mesh(make(), new THREE.MeshBasicMaterial({ color: q[i % q.length] })); m.position.set(x, z, 0); m.scale.setScalar(k * (id === 'confetti' ? 1.4 : 1)); o.add(m); }); turn = 0; d = 1.35; }
    else { const f = new Fighter(heroCast(l), 0, -1); f.root.rotation.y = f.face = Math.PI; for (let i = 0; i < 40; i++) f.show(id, { hop: .1, flex: .1, break: .7, floss: .05, moon: .2 }[id] ?? .3, 1 / 60); for (let i = 0; i < 9; i++) f.show(id, ({ hop: .1, flex: .1, break: .7, floss: .05, moon: .2 }[id] ?? .3) + i / 60, 1 / 60); o = f.root; o.position.y = 0; y = .75; d = 4.1; turn = Math.PI; }
    o.rotation.y = turn; this.set.add(o); eye.position.set(0, y + d * .12, d); eye.lookAt(0, y, 0); const r = gl.getPixelRatio(), W = gl.domElement, px = Math.min(128, W.width, W.height); gl.setViewport(0, 0, px / r, px / r); gl.setScissor(0, 0, px / r, px / r); gl.setScissorTest(true); gl.render(this.set, eye); gl.setScissorTest(false); gl.setViewport(0, 0, W.width / r, W.height / r); this.set.remove(o);
    const pic = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }); pic.getContext('2d').drawImage(W, 0, W.height - px, px, px, 0, 0, 128, 128); if (this.pics.size > 160) this.pics.clear(); this.pics.set(this.key(id), pic); scrap(o); this.paste(c);
  }
}
export function scrap(o) { o.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); }
