// Small line pictures for buttons.
const svg = d => `<svg viewBox="0 0 100 100" aria-hidden="true">${d}</svg>`;
export const ICON = {
  shirt: svg('<path class="f" d="M34 14 L8 32 L20 52 L30 46 V88 H70 V46 L80 52 L92 32 L66 14 Q50 30 34 14 Z"/>'), cup: svg('<path class="f" d="M28 12 H72 V38 Q72 60 50 62 Q28 60 28 38 Z M44 62 H56 V76 H70 V88 H30 V76 H44 Z"/><path class="l" d="M28 20 H12 Q12 44 30 46 M72 20 H88 Q88 44 70 46"/>'),
  podium: svg('<path class="f" d="M36 22 H64 V88 H36 Z M8 46 H36 V88 H8 Z M64 58 H92 V88 H64 Z"/>'), gear: svg('<path class="f" d="M42 8 H58 L61 21 L73 28 L86 24 L94 38 L84 47 V55 L94 64 L86 77 L73 73 L61 80 L58 92 H42 L39 80 L27 73 L14 77 L6 64 L16 55 V47 L6 38 L14 24 L27 28 L39 21 Z"/><circle class="h" cx="50" cy="50" r="14"/>'),
  back: svg('<path class="f" d="M10 50 L50 14 V36 H90 V64 H50 V86 Z"/>'), dice: svg('<rect class="f" x="14" y="14" width="72" height="72" rx="14"/><circle class="h" cx="33" cy="33" r="7"/><circle class="h" cx="67" cy="33" r="7"/><circle class="h" cx="50" cy="50" r="7"/><circle class="h" cx="33" cy="67" r="7"/><circle class="h" cx="67" cy="67" r="7"/>'),
  camera: svg('<path class="f" d="M8 30 H28 L36 16 H64 L72 30 H92 V84 H8 Z"/><circle class="h" cx="50" cy="55" r="16"/>'), lock: svg('<path class="l" d="M32 48 V32 Q32 14 50 14 Q68 14 68 32 V48"/><rect class="f" x="20" y="46" width="60" height="42" rx="8"/>'), tick: svg('<path class="l" d="M16 54 L40 78 L84 24"/>'),
  acc: svg('<path class="l" d="M50 4 V26 M50 74 V96 M4 50 H26 M74 50 H96"/><circle class="l" cx="50" cy="50" r="30"/><circle class="f" cx="50" cy="50" r="11"/>'), speed: svg('<path class="f" d="M60 4 L16 56 H44 L36 96 L84 40 H54 Z"/>'),
};
export const coin = '<svg class="coin" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><path d="M50 24 L58 42 L77 44 L62 57 L67 76 L50 66 L33 76 L38 57 L23 44 L42 42 Z"/></svg>';
