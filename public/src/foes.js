// The boxers, as data. hand: which of HIS hands, seen from the player's side ('left' is on the left of the screen).
// An overhead comes down across the ring, so the safe side is the one it starts from.
export const FOES = {
  chef: {
    title: 'CHEF MEATBALL', line: 'ORDER UP!', hp: 34, dizzyAt: 13, dizzyFor: 2.4, gap: [.9, 1.7],
    moves: [
      [{ kind: 'overhead', wind: 1.05 }],
      [{ kind: 'straight', wind: .85 }],
      [{ kind: 'hook', wind: .95 }],
      [{ kind: 'upper', wind: .95 }],
      [{ kind: 'straight', wind: .8 }, { kind: 'hook', wind: .85 }],
    ],
  },
};
