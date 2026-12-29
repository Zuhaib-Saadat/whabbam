// What kind of creature the player's boxer is: human, skeleton, zombie, alien, robot or beast. Only looks, the rules never read it. How the heads are built is in heads.js.
// Everybody has the same top of the head, so all hair and hats fit; they differ from the brows down and in what is added on.
// col: which of the saved colours is his skin. bit: the slot with his own details. no: what does not go with him. It is hidden, never deleted: back as a human he has it again.
const PAINT = ['none', 'stripes', 'star'], but = (all, ok) => all.split(' ').filter(i => !ok.includes(i)), MAKEUP = 'blush lips freckles shadow stripes star kitty glam', MARKS = 'bags scar plaster shiner tooth';
export const KIND = {
  human: { col: 'skin' }, zombie: { col: 'deadCol', bit: 'deadBit' }, alien: { col: 'alienCol', bit: 'alienBit', no: { face: ['hoops'] } },
  skeleton: { col: 'boneCol', bit: 'boneBit', no: { face: ['hoops'], makeup: but(MAKEUP, PAINT), marks: but(MARKS, ['tooth']) } },
  robot: { col: 'robotCol', bit: 'robotBit', no: { face: ['hoops'], makeup: but(MAKEUP, PAINT), marks: but(MARKS, ['plaster', 'tooth']) } },
  beast: { col: 'beastCol', bit: 'beastBit', no: { face: ['hoops'], makeup: but(MAKEUP, PAINT), marks: but(MARKS, ['scar', 'plaster', 'tooth']), beard: ['goatee', 'full', 'big'], tash: ['broom', 'curl'] } },
};
export const kindOf = l => KIND[l.kind] || KIND.human;
export const fits = (l, slot, id) => !kindOf(l).no?.[slot]?.includes(id);
// The look as it is really drawn: his own skin and details, without what does not fit. A human comes out exactly as he went in, and doing it twice changes nothing.
export function suit(l) { const k = kindOf(l); if (!k.bit) return l; const o = { ...l, skin: l[k.col], bit: l[k.bit] }; for (const s in k.no) if (!fits(l, s, l[s])) o[s] = 'none'; return o; }
