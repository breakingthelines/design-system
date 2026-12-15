/* ─────────────────────────────────────────────────────────────────────────────
 * Archetype glyphs, drawn for Gab's hexagon badges (Player Page, Figma
 * 3808:9130 Archetypes rows). Every glyph sits on the same 24x24 grid inside
 * the same hexagon and is knocked out of it, so it reads as the card colour.
 *
 * Grammar, so families read through the drawing rather than colour:
 * - a filled dot is the ball; a solid arrow is a run or a carry; a dashed
 *   line is a pass;
 * - a goal frame or a penalty box marks the finishers;
 * - a left touchline marks the wide players;
 * - music marks the passers who set the tempo;
 * - Gab's four (bolt, crosshair, cloche, wand) are kept as he drew them.
 *
 * Strokes are 1.5 wide with round caps and joins; glyphs stay inside
 * x 6..18, y 6..18.
 * ──────────────────────────────────────────────────────────────────────────── */

/** A stroked path, a filled shape, or a filled ball. */
export type ArchetypeGlyphPart =
  | string
  | { d: string; fill: true }
  | { d: string; dash: string }
  | { ball: [cx: number, cy: number, r?: number] };

/** Pointy-top hexagon, drawn 1 unit inside the box so its 2-unit round stroke gives soft corners. */
export const ARCHETYPE_HEXAGON_PATH = 'M12 2L20.66 7V17L12 22L3.34 17V7Z';

const BALL_R = 1.75;

function arrowUp(x: number, y: number): string {
  return `M${x - 2} ${y + 2}L${x} ${y}L${x + 2} ${y + 2}`;
}

export const ARCHETYPE_GLYPHS: Record<string, readonly ArchetypeGlyphPart[]> = {
  /* ── Finishers ─────────────────────────────────────────────────────── */
  // Penalty box on the goal line with the ball inside it.
  'box-threat': ['M6.5 7.5H17.5', 'M8.5 7.5V14.5H15.5V7.5', { ball: [12, 11.25, BALL_R] }],
  // The fox in the box.
  poacher: ['M7 6.5L10 9.5H14L17 6.5V12.5L12 17.5L7 12.5Z', { ball: [12, 13.5, 1.1] }],
  // Goal frame with the ball tucked into the top corner.
  clinical: ['M6.5 17V8H17.5V17', { ball: [15, 10.5, BALL_R] }],
  // A runner arriving into the box from deep.
  'late-runner': [
    'M6.5 7H17.5',
    'M8.5 7V11.5H10.5',
    'M13.5 11.5H15.5V7',
    'M12 17.5V9',
    arrowUp(12, 9),
  ],
  // Touchline and Gab's target: shooting from wide.
  'wide-threat': [
    'M7 6.5V17.5',
    'M17 12A3.5 3.5 0 1 1 10 12A3.5 3.5 0 1 1 17 12Z',
    { ball: [13.5, 12, 1] },
  ],
  // Gab's crosshair.
  'goal-threat': [
    'M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12Z',
    'M12 6V8',
    'M12 16V18',
    'M6 12H8',
    'M16 12H18',
    { ball: [12, 12, 1.1] },
  ],

  /* ── Strikers who hold, carry and win it ───────────────────────────── */
  // The point long balls aim at.
  'target-forward': [
    'M12 17.5C12 17.5 16.5 13.75 16.5 10.75A4.5 4.5 0 0 0 7.5 10.75C7.5 13.75 12 17.5 12 17.5Z',
    { ball: [12, 10.75, BALL_R] },
  ],
  // Hold-up play: the ball sticks to him.
  'target-man': ['M8.5 6.5V12A3.5 3.5 0 0 0 15.5 12V6.5', 'M7 9H10', 'M14 9H17'],
  // Handful: strength on the ball.
  'carrying-forward': [
    'M6.5 10V14',
    'M8.75 8.5V15.5',
    'M15.25 8.5V15.5',
    'M17.5 10V14',
    'M8.75 12H15.25',
  ],
  // A carry: the ball with its trail.
  'ball-runner': ['M6.5 9.5H10.5', 'M7.5 12H11.5', 'M6.5 14.5H10.5', { ball: [15, 12, 2.25] }],
  // Gab's bolt.
  dribbler: ['M13.5 6.5L8.5 13H12L10.5 17.5L15.5 11H12Z'],
  // Link play.
  'link-forward': [
    'M12.5 9L14 7.5A2.47 2.47 0 0 1 17.5 11L15 13.5',
    'M11.5 15L10 16.5A2.47 2.47 0 0 1 6.5 13L9 10.5',
    'M10 14L14 10',
  ],

  /* ── Wide players (touchline on the left) ──────────────────────────── */
  // Touchline and a spark of invention.
  'wide-creator': [
    'M7 6.5V17.5',
    'M13.5 7.5Q13.5 12 18 12Q13.5 12 13.5 16.5Q13.5 12 9 12Q13.5 12 13.5 7.5Z',
  ],
  // Touchline and a cross swung into the middle.
  'wide-provider': ['M7 6.5V17.5', 'M9.5 17C9.5 11.5 12 9 16.5 9', 'M14.5 7L16.5 9L14.5 11'],
  // Up the flank, then cutting inside.
  'inside-forward': ['M16 17.5V13L9 7', 'M9 10V7H12'],
  // Running round the outside of a team-mate.
  overlapper: [
    'M11 17.5C6 13.5 7 8.5 11.5 6.5',
    'M8.75 6.25L11.5 6.5L10.75 9.25',
    { ball: [14, 12, BALL_R] },
  ],

  /* ── Pressers and ball winners ─────────────────────────────────────── */
  // Closing the ball down from both sides.
  presser: ['M6.5 9L9.5 12L6.5 15', 'M17.5 9L14.5 12L17.5 15', { ball: [12, 12, BALL_R] }],
  // Pressing high: up the pitch, twice.
  'pressing-forward': ['M8 12.5L12 8.5L16 12.5', 'M8 16.5L12 12.5L16 16.5'],
  // Winning it back: the ball turned over.
  'ball-winner': [
    'M7.5 12A4.5 4.5 0 1 1 12 16.5',
    'M10 14.5L12 16.5L10 18.5',
    { ball: [12, 12, BALL_R] },
  ],
  // Box to box, without end.
  engine: [
    'M12 12C10.5 9.75 7 9.5 7 12C7 14.5 10.5 14.25 12 12C13.5 9.75 17 9.5 17 12C17 14.5 13.5 14.25 12 12Z',
  ],
  // Both directions.
  'two-way': [
    'M9.5 17.5V6.5',
    arrowUp(9.5, 6.5),
    'M14.5 6.5V17.5',
    'M12.5 15.5L14.5 17.5L16.5 15.5',
  ],

  /* ── Passers ───────────────────────────────────────────────────────── */
  // Keeps the tempo.
  metronome: ['M8.5 17.5L10.5 6.5H13.5L15.5 17.5Z', 'M12 14.5L16.5 9'],
  // Sets the tune from deep.
  conductor: [
    'M9.5 15V8L16 6.75V14',
    { d: 'M9.5 15A1.75 1.4 0 1 1 6 15A1.75 1.4 0 1 1 9.5 15Z', fill: true },
    { d: 'M16 14A1.75 1.4 0 1 1 12.5 14A1.75 1.4 0 1 1 16 14Z', fill: true },
  ],
  // Gab's cloche: the final ball served up.
  'final-ball': ['M7.5 15.5A4.5 4.5 0 0 1 16.5 15.5', 'M6.5 15.5H17.5', 'M12 8.75V11'],
  // Gab's wand.
  playmaker: ['M7 17L13 11', 'M15.5 6.5V10.5', 'M13.5 8.5H17.5', 'M8.5 7.75V10.25', 'M7.25 9H9.75'],
  // Through the lines.
  'line-breaker': [
    'M6.5 10H9.75',
    'M14.25 10H17.5',
    'M6.5 14H9.75',
    'M14.25 14H17.5',
    'M12 17.5V6.5',
    arrowUp(12, 6.5),
  ],
  // A long pass forward from the back.
  distributor: [
    { ball: [8, 16, BALL_R] },
    { d: 'M10 14L16.5 7.5', dash: '2 2.25' },
    'M13.5 7.5H16.5V10.5',
  ],
  // The long ball from the back.
  quarterback: [
    'M7 17C6.5 12 12 6.5 17 7C17.5 12 12 17.5 7 17Z',
    'M10.5 13.5L13.5 10.5',
    'M10.5 11.5L12.5 13.5',
  ],
  // Calm on the ball: a level with the bubble centred.
  composed: [
    'M8.5 9.5H15.5A2.5 2.5 0 0 1 15.5 14.5H8.5A2.5 2.5 0 0 1 8.5 9.5Z',
    { ball: [12, 12, 1.25] },
  ],

  /* ── Defenders ─────────────────────────────────────────────────────── */
  // In front of the back line.
  screen: ['M12 6.5L17 8.5V12C17 15 14.5 16.75 12 17.75C9.5 16.75 7 15 7 12V8.5Z'],
  // Nothing gets past.
  stopper: ['M7 8H17V16H7Z', 'M7 12H17', 'M12 8V12', 'M9.5 12V16', 'M14.5 12V16'],
  // Cuts the pass out.
  interceptor: [
    'M10.25 9.5A1.75 1.75 0 1 1 6.75 9.5A1.75 1.75 0 1 1 10.25 9.5Z',
    'M10.25 14.5A1.75 1.75 0 1 1 6.75 14.5A1.75 1.75 0 1 1 10.25 14.5Z',
    'M9.75 10.5L17.5 15.5',
    'M9.75 13.5L17.5 8.5',
  ],
  // Defends without the card.
  'clean-defender': ['M9 7H15V17H9Z', 'M7 16.5L17 7.5'],
  // Wins his battles.
  'duel-winner': [
    'M7 7L14 14',
    'M12.5 15.5L15.5 12.5',
    'M14.75 14.75L17 17',
    'M17 7L10 14',
    'M8.5 12.5L11.5 15.5',
    'M9.25 14.75L7 17',
  ],
  // Locks his flank.
  lockdown: [
    'M8 11.5H16V17H8Z',
    'M9.75 11.5V9.25A2.25 2.25 0 0 1 14.25 9.25V11.5',
    { ball: [12, 14.25, 1] },
  ],
  // Up for the header.
  aerial: ['M12 17.5V11.5', arrowUp(12, 11.5), { ball: [12, 7.5, BALL_R] }, 'M8.5 17.5H15.5'],
};

export const ARCHETYPE_ICON_IDS = Object.keys(ARCHETYPE_GLYPHS);
