import { useEffect, useRef } from 'react';

import preview from '#.storybook/preview';

import { drawFaceCanvas } from './draw-face-canvas';
import { FaceDOM } from './face-dom';
import { FACE_ASPECT, FACE_COLORS, type FaceImage, type FaceSpec } from './face-spec';

const meta = preview.meta({
  title: 'Page Flip/Crest Plates',
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Crests and competition logos are drawn in full colour on a small light plate on every ' +
          'face: white for coloured or dark marks, grey for white marks (the Premier League lion, ' +
          'the white Ligue 1 mark) via FaceImage.plate. FaceDOM (top) and drawFaceCanvas (bottom, ' +
          'the 3D texture) draw the same plate.',
      },
    },
  },
});

const CDN = 'https://cdn.breakingthelines.app/media/resolved';
const API = 'https://media.api-sports.io/football/teams';
const mark = (url: string, monogram: string, plate?: FaceImage['plate']): FaceImage => ({
  url,
  monogram,
  fit: 'contain',
  plate,
});

const serieA = mark(`${CDN}/competition/btl_football_competition_ld1f8a49a`, 'SA');
const premierLeague = mark(`${CDN}/competition/btl_football_competition_lb3d230cb`, 'PL', 'grey');
const ligue1 = mark(`${CDN}/competition/btl_football_competition_l55ddfaa7`, 'L1', 'grey');
const como = mark(`${API}/895.png`, 'CO');
const arsenal = mark(`${API}/42.png`, 'AR');
const milan = mark(`${API}/489.png`, 'MI');

const cover: FaceSpec = {
  kind: 'cover',
  issueNumber: 1,
  kicker: 'Official First Touch',
  date: 'No. 01 · 15 Dec 2026',
  handle: '@rahulzola',
  clubs: [como, arsenal, milan],
  leagues: [serieA, premierLeague, ligue1],
  coverLine: 'Como are fifth with the best defence in Serie A',
};

const inner: FaceSpec = {
  kind: 'content',
  eyebrow: 'Your football',
  heading: 'Clubs and leagues',
  folio: 3,
  body: {
    type: 'list',
    items: [
      { media: como, name: 'Como', secondary: 'Serie A' },
      { media: arsenal, name: 'Arsenal', secondary: 'Premier League' },
      { media: serieA, name: 'Serie A', secondary: 'Italy' },
      { media: premierLeague, name: 'Premier League', secondary: 'England' },
      { media: ligue1, name: 'Ligue 1', secondary: 'France' },
    ],
  },
};

const faces: { name: string; spec: FaceSpec }[] = [
  { name: 'Cover', spec: cover },
  { name: 'Inner page', spec: inner },
];

function CanvasFace({ spec }: { spec: FaceSpec }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    const run = async () => {
      await Promise.allSettled(
        ["500 28px 'Inter'", "600 22px 'Inter'", "700 64px 'Inter'", "800 64px 'Inter'"].map((f) =>
          document.fonts.load(f)
        )
      );
      const urls = new Set<string>();
      const take = (m?: FaceImage) => m?.url && urls.add(m.url);
      if (spec.kind === 'cover') [...(spec.clubs ?? []), ...(spec.leagues ?? [])].forEach(take);
      if (spec.kind === 'content' && spec.body.type === 'list')
        spec.body.items.forEach((i) => take(i.media));
      const images = new Map<string, HTMLImageElement>();
      await Promise.all(
        [...urls].map(async (u) => {
          const img = new Image();
          img.src = u;
          await img.decode().catch(() => undefined);
          if (img.width) images.set(u, img);
        })
      );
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

function Sheet({ spec, width, name }: { spec: FaceSpec; width: number; name: string }) {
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
        <FaceDOM spec={spec} headingFont="inter" />
      </div>
      <div style={{ ...frame, marginTop: 12 }}>
        <CanvasFace spec={spec} />
      </div>
    </figure>
  );
}

function Plates({ width }: { width: number }) {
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
      {faces.map((f) => (
        <Sheet key={f.name} spec={f.spec} width={width} name={f.name} />
      ))}
    </div>
  );
}

export const Large = meta.story({ render: () => <Plates width={520} /> });
export const Small = meta.story({ render: () => <Plates width={240} /> });
