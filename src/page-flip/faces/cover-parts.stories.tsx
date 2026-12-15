import { useEffect, useRef } from 'react';

import preview from '#.storybook/preview';

import { drawFaceCanvas } from './draw-face-canvas';
import { FaceDOM } from './face-dom';
import { FACE_ASPECT, FACE_COLORS, type CoverFaceSpec } from './face-spec';

const meta = preview.meta({
  title: 'Page Flip/Cover Parts',
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The Issue #1 cover parts: byline, "This week" call-out, stamp and cover line. Each ' +
          'is drawn by FaceDOM (top) and drawFaceCanvas (bottom, the 3D texture) from the same ' +
          'CoverFaceSpec, so the live pane and the reveal match. FaceDOM tags every part with ' +
          'data-part; splitText adds a span per handle character and per cover-line word.',
      },
    },
  },
});

const PHOTO = 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=1280&q=80';

const base: CoverFaceSpec = {
  kind: 'cover',
  issueNumber: 1,
  kicker: 'Official First Touch',
  date: 'No. 01 · 15 Dec 2026',
  handle: '@rahulzola',
  clubs: [
    { url: null, monogram: 'CO', fit: 'contain' },
    { url: null, monogram: 'AC', fit: 'contain' },
  ],
  leagues: [{ url: null, monogram: 'SA', fit: 'contain' }],
};

const byline: CoverFaceSpec['byline'] = {
  handles: ['btl', 'tommy', 'gab'],
  avatars: [
    { url: null, monogram: 'B', tint: '#eb0000' },
    { url: null, monogram: 'T', tint: '#2b2b2b' },
    { url: null, monogram: 'G', tint: '#807c7c' },
  ],
};
const thisWeek: CoverFaceSpec['thisWeek'] = {
  fixture: 'AC Milan v Como',
  kickoff: 'Sat 19 Dec, 17:00',
};
const stamp: CoverFaceSpec['stamp'] = { label: 'First call', value: '1-2' };
const coverLine = 'Como are fifth with the best defence in Serie A';

const all: CoverFaceSpec = { ...base, byline, thisWeek, stamp, coverLine };
const withPhoto: CoverFaceSpec = { ...all, coverImage: { url: PHOTO } };

const variants: { name: string; spec: CoverFaceSpec }[] = [
  { name: 'None', spec: base },
  { name: 'Byline', spec: { ...base, byline } },
  { name: 'This week', spec: { ...base, thisWeek } },
  { name: 'Stamp', spec: { ...base, stamp } },
  { name: 'Cover line', spec: { ...base, coverLine } },
  { name: 'All', spec: all },
  { name: 'All with photo', spec: withPhoto },
];

/** The 3D path's texture for the same spec. */
function CanvasFace({ spec }: { spec: CoverFaceSpec }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    const run = async () => {
      await Promise.allSettled(
        ["500 28px 'Inter'", "600 22px 'Inter'", "700 64px 'Inter'", "800 64px 'Inter'"].map((f) =>
          document.fonts.load(f)
        )
      );
      const images = new Map<string, HTMLImageElement>();
      if (spec.coverImage) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = spec.coverImage.url;
        await img.decode().catch(() => undefined);
        if (img.width) images.set(spec.coverImage.url, img);
      }
      const host = ref.current;
      if (!live || !host) return;
      const canvas = drawFaceCanvas(spec, { images, headingFont: 'inter' });
      canvas.style.cssText = 'width:100%;height:100%;display:block';
      host.replaceChildren(canvas);
    };
    void run();
    return () => {
      live = false;
    };
  }, [spec]);
  return <div ref={ref} style={{ width: '100%', height: '100%' }} />;
}

function Sheet({ spec, width, name }: { spec: CoverFaceSpec; width: number; name: string }) {
  const frame = {
    width,
    aspectRatio: String(FACE_ASPECT),
    overflow: 'hidden',
    borderRadius: 3,
    boxShadow: '0 18px 50px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.05)',
  } as const;
  return (
    <figure style={{ margin: 0 }}>
      <figcaption style={{ color: '#807c7c', font: '500 12px Inter, sans-serif', marginBottom: 8 }}>
        {name}
      </figcaption>
      <div style={frame}>
        <FaceDOM spec={spec} headingFont="inter" splitText />
      </div>
      <div style={{ ...frame, marginTop: 12 }}>
        <CanvasFace spec={spec} />
      </div>
    </figure>
  );
}

function Parts({ width }: { width: number }) {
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
      {variants.map((v) => (
        <Sheet key={v.name} spec={v.spec} width={width} name={v.name} />
      ))}
    </div>
  );
}

/** Each cover part alone, then together, then with a photo, at 240px. FaceDOM above, canvas below. */
export const PartsSmall = meta.story({
  render: () => <Parts width={240} />,
});

/** The same at 560px. */
export const PartsLarge = meta.story({
  render: () => <Parts width={560} />,
});

/** A long cover line, a grade stamp and two follows, to see the clamps. */
export const Clamps = meta.story({
  render: () => (
    <div style={{ display: 'flex', gap: 24, padding: 24, background: FACE_COLORS.stage }}>
      <Sheet
        width={420}
        name="Long line, grade stamp, two follows"
        spec={{
          ...withPhoto,
          coverLine:
            'Arteta is right to rotate. A title race is won in March by the squad that still has legs',
          stamp: { label: 'First grade', value: '2' },
          thisWeek: {
            fixture: 'Brighton and Hove Albion v Wolverhampton Wanderers',
            kickoff: 'Sun 20 Dec, 16:30',
          },
          byline: { handles: ['btl', 'tommy'], avatars: byline!.avatars.slice(0, 2) },
        }}
      />
    </div>
  ),
});
