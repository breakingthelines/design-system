import preview from '#.storybook/preview';

import { IssueReader, type IssueMeta } from './issue-reader';
import { FaceDOM } from '../faces/face-dom';
import { FACE_ASPECT, FACE_COLORS, type FaceSpec } from '../faces/face-spec';

const meta = preview.meta({
  title: 'Page Flip/Issue Reader',
  component: IssueReader,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Open a frozen Issue. Content is structured FaceSpecs (one source of truth), drawn ' +
          'to textures (crisp type, real crests/photos, the owner doodle composited into inner ' +
          'pages). The page turn is paper: a developable cone curl bound at the spine, curling ' +
          'from where it is held, falling under gravity when let go and landing flat. Drag, ' +
          'flick, tap, arrow keys. The desktop shows a spread leaning back on a desk, a phone ' +
          'one page at a time. It draws on demand (zero frames at rest), steps down a quality ' +
          'tier if it cannot hold 60fps, and uses a CSS strip curl where WebGL2 is missing. ' +
          'Under reduced motion it is a calm static column. Powers the onboarding Issue #1 ' +
          'reveal (mode="reveal").',
      },
    },
  },
});

// Real photos from a CORS-`*` host so the localhost canvas stays clean (the BTL
// CDN only allows the prod origin; in prod the real crests/photos load).
const COVER_PHOTO = 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=1280&q=80';
const PLAYER_PHOTO = 'https://images.unsplash.com/photo-1459865264687-595d652de67e?w=1280&q=80';

const issue: IssueMeta = {
  id: 'first-touch/tommy',
  title: 'Tommy Anderson · First Touch',
  issueNumber: 1,
  handle: '@tommy',
  byline: 'Tommy Anderson',
  publishedAt: '2026-06-12T00:00:00Z',
};

const specs: FaceSpec[] = [
  {
    kind: 'cover',
    issueNumber: 1,
    kicker: 'Official First Touch',
    date: '12 JUN 2026',
    handle: '@tommy',
    clubs: [
      { url: null, monogram: 'AR', fit: 'contain' },
      { url: null, monogram: 'CH', fit: 'contain' },
      { url: null, monogram: 'BR', fit: 'contain' },
    ],
    leagues: [
      { url: null, monogram: 'PL', fit: 'contain' },
      { url: null, monogram: 'LL', fit: 'contain' },
    ],
    coverImage: { url: COVER_PHOTO, transform: { scale: 1.06, x: 0, y: -0.15 } },
  },
  {
    kind: 'content',
    eyebrow: 'Your football',
    heading: 'The teams you picked',
    folio: 1,
    body: {
      type: 'list',
      items: [
        {
          media: { url: null, monogram: 'AR', fit: 'contain', tint: '#9b1b22' },
          name: 'Arsenal',
          secondary: 'Premier League',
        },
        {
          media: { url: null, monogram: 'BR', fit: 'contain', tint: '#1f6b3a' },
          name: 'Brazil',
          secondary: 'National team',
        },
        {
          media: { url: null, monogram: 'MØ', fit: 'cover', tint: '#2b2b2b' },
          name: 'José Mourinho',
          secondary: 'Manager',
        },
      ],
    },
  },
  {
    kind: 'content',
    eyebrow: 'Your first grade',
    folio: 2,
    body: {
      type: 'stat',
      big: '8.5',
      unit: '/ 10',
      caption: 'Logged. It counts toward the club average.',
    },
  },
  { kind: 'photo', url: PLAYER_PHOTO, eyebrow: 'In your corner', caption: 'Matchday' },
  {
    kind: 'content',
    eyebrow: "Who you're reading",
    heading: 'Your first follows',
    folio: 3,
    body: {
      type: 'list',
      items: [
        {
          media: { url: null, monogram: 'TF', tint: '#2b2b2b' },
          name: 'Tifo Football',
          secondary: '@tifofootball',
        },
        {
          media: { url: null, monogram: 'AT', tint: '#2b2b2b' },
          name: 'The Athletic',
          secondary: '@theathletic',
        },
      ],
    },
  },
  {
    kind: 'back',
    kicker: 'Official First Touch',
    date: '12 JUN 2026',
    line: 'This is your First Touch.',
    ctaLead: 'Time to start',
    ctaAccent: 'Breaking The Lines',
    colophon: 'First Touch · @tommy',
  },
];

const Stage = ({ children }: { children: React.ReactNode }) => (
  <div style={{ width: '100vw', height: '100vh', background: FACE_COLORS.stage }}>{children}</div>
);

/** The Issue #1 reveal in the 3D book, Inter headings. */
export const Reveal = meta.story({
  render: () => (
    <Stage>
      <IssueReader
        issue={issue}
        specs={specs}
        mode="reveal"
        headingFont="inter"
        className="size-full"
      />
    </Stage>
  ),
});

/** One page at a time, as on a phone: 7 turns for 8 faces. Press the right 65% and drag left, or tap. */
export const SinglePage = meta.story({
  render: () => (
    <Stage>
      <div style={{ width: 390, height: 844, margin: '0 auto' }}>
        <IssueReader
          issue={issue}
          specs={specs}
          mode="reveal"
          layout="single"
          className="size-full"
        />
      </div>
    </Stage>
  ),
});

/** The CSS strip curl: the fallback for weak or missing WebGL2. Same fall, same gestures, no diagonal curl. */
export const StripCurl = meta.story({
  render: () => (
    <Stage>
      <IssueReader issue={issue} specs={specs} mode="reveal" quality="2d" className="size-full" />
    </Stage>
  ),
});

/** Quality pinned to the lowest WebGL tier: 14 x 6 leaf grid, DPR 1, no grain. */
export const LowTier = meta.story({
  render: () => (
    <Stage>
      <IssueReader issue={issue} specs={specs} mode="reveal" quality="low" className="size-full" />
    </Stage>
  ),
});

/** Same issue, Le Monde (serif) headings — the alternate heading-font choice. */
export const LeMondeHeadings = meta.story({
  render: () => (
    <Stage>
      <IssueReader
        issue={issue}
        specs={specs}
        mode="reveal"
        headingFont="le-monde"
        className="size-full"
      />
    </Stage>
  ),
});

/** Everyday read mode (no close ceremony). */
export const Read = meta.story({
  render: () => (
    <Stage>
      <IssueReader
        issue={issue}
        specs={specs}
        mode="read"
        headingFont="inter"
        className="size-full"
      />
    </Stage>
  ),
});

// Issue #1 faces that stress the layout: a short stat, a name that used to break
// mid-word ("Como") and the closing back face.
const stress: FaceSpec[] = [
  specs[0],
  specs[1],
  {
    kind: 'content',
    eyebrow: 'Your first call',
    folio: 2,
    body: {
      type: 'stat',
      big: 'Como',
      caption: 'Predicted to finish top of the group.',
      align: 'top',
    },
  },
  specs[2],
  {
    kind: 'content',
    eyebrow: 'Your first call',
    folio: 3,
    body: { type: 'stat', big: 'Bosnia & Herzegovina', caption: 'Your pick to go through.' },
  },
  specs[5],
];

// The first Thought page, short and at the 200 character limit.
const thoughtBody = {
  authorName: 'Rahul Zola',
  handle: 'rahulzola',
  date: '15 Dec 2026',
  avatar: { url: PLAYER_PHOTO, monogram: 'R' },
} as const;
const quoteFaces: FaceSpec[] = [
  {
    kind: 'content',
    eyebrow: 'Your first Thought',
    folio: 4,
    body: {
      type: 'quote',
      text: 'Como are fifth with the best defence in Serie A. San Siro on Saturday tells us if it is real.',
      ...thoughtBody,
    },
  },
  {
    kind: 'content',
    eyebrow: 'Your first Thought',
    folio: 4,
    body: {
      type: 'quote',
      text: 'Arteta is right to rotate. A title race is won in March by the squad that still has legs, and City have spent two seasons showing us exactly how that works when the fixtures stack up and the margin is one goal.',
      ...thoughtBody,
    },
  },
];

function FaceRow({ width, faces = stress }: { width: number; faces?: FaceSpec[] }) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 24,
        padding: 24,
        background: FACE_COLORS.stage,
        minHeight: '100vh',
      }}
    >
      {faces.map((spec, i) => (
        <div
          key={i}
          style={{
            width,
            aspectRatio: String(FACE_ASPECT),
            overflow: 'hidden',
            borderRadius: 3,
            boxShadow: '0 18px 50px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.05)',
          }}
        >
          <FaceDOM spec={spec} headingFont="inter" />
        </div>
      ))}
    </div>
  );
}

/** Issue #1 faces on a small page (240px). Type scales with the page, never the window. */
export const FacesSmall = meta.story({
  render: () => <FaceRow width={240} />,
});

/** The same faces on a large page (560px). */
export const FacesLarge = meta.story({
  render: () => <FaceRow width={560} />,
});

/**
 * Three faces (cover, picks, back): an odd count. The reader seats the back face
 * as the outside of the last leaf, so the last turn never shows a blank page.
 */
export const OddFaceCount = meta.story({
  render: () => (
    <Stage>
      <IssueReader
        issue={issue}
        specs={[specs[0], specs[1], specs[5]]}
        mode="reveal"
        headingFont="inter"
        className="size-full"
      />
    </Stage>
  ),
});

/** The first Thought page on a small page (240px). */
export const ThoughtSmall = meta.story({
  render: () => <FaceRow width={240} faces={quoteFaces} />,
});

/** The first Thought page on a large page (560px). */
export const ThoughtLarge = meta.story({
  render: () => <FaceRow width={560} faces={quoteFaces} />,
});
