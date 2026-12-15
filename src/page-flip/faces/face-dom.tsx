// FaceDOM — render a FaceSpec as real DOM, for the static (no-WebGL /
// reduced-motion) fallback reader. The same specs that feed the 3D canvas
// renderer feed this, so the issue reads identically in either mode. Tasteful,
// not a pixel-twin of the canvas: the dark token system, Inter/Le Monde
// headings, real crests/photos with a monogram fallback.
//
// Every size is in container query units (cqw = 1% of the PAGE width), never
// viewport units, so type and insets scale with the page whatever the window.

import { useRef, useState } from 'react';

import {
  BYLINE_MAX_AVATARS,
  bylineText,
  clampCoverLine,
  clampQuoteText,
  type CoverFaceSpec,
  type CoverTransform,
  type FaceImage,
  type FaceSpec,
  type HeadingFont,
} from './face-spec';
import {
  COVER_COLUMN_GAP_CQW,
  COVER_LOGO_CQW,
  COVER_LOGO_GAP_CQW,
  COVER_TYPE as T,
  FACE_INSET_CQW,
  STAMP_ROTATE_DEG,
  coverColumnWidthCqw,
  coverLineSizeCqw,
  quoteSizeCqw,
  statSizeCqw,
} from './face-layout';
import { whitenLogo } from './whiten-logo';

function headingClass(font: HeadingFont): string {
  return font === 'le-monde' ? 'font-display' : 'font-sans';
}

/** The BTL bracket mark. */
function Mark({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 40 38.53" fill="none" className={className} style={style} aria-hidden="true">
      <path
        d="M17.142 0V11.709H12.442V26.83H17.142V38.53H0V0H17.142Z"
        fill="var(--color-red-100, #eb0000)"
      />
      <path
        d="M40 0V38.53H22.863V26.83H27.563V11.709H22.863V0H40Z"
        fill="var(--color-red-100, #eb0000)"
      />
    </svg>
  );
}

/**
 * A crest/logo whitened by the SAME `whitenLogo` the 3D book uses, drawn into a
 * canvas at the source's own resolution so the static poster matches the 3D pages
 * and stays crisp (CSS `object-contain` scales it into the display box). The
 * source is loaded crossOrigin (cache-busted to share the canvas-texture loader's
 * key). On any failure (no CORS, 404, no context) it renders `fallback`.
 */
function WhitenedLogo({
  url,
  className,
  style,
  fallback,
}: {
  url: string;
  className?: string;
  style?: React.CSSProperties;
  fallback: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  const doneFor = useRef<string | null>(null);

  const drawTo = (canvas: HTMLCanvasElement | null) => {
    if (!canvas || doneFor.current === url) return;
    doneFor.current = url;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.addEventListener('load', () => {
      const light = whitenLogo(img);
      const ctx = canvas.getContext('2d');
      if (!light || !ctx) {
        setFailed(true);
        return;
      }
      canvas.width = light.width;
      canvas.height = light.height;
      ctx.drawImage(light, 0, 0);
    });
    img.addEventListener('error', () => setFailed(true));
    img.src = `${url}${url.includes('?') ? '&' : '?'}__cors=1`;
  };

  if (failed) return <>{fallback}</>;
  return <canvas ref={drawTo} className={className} style={style} aria-hidden="true" />;
}

/** A size in container-width units with a pixel floor so tiny pages stay legible. */
const cq = (cqw: number, minPx = 0): string => (minPx ? `max(${minPx}px, ${cqw}cqw)` : `${cqw}cqw`);

/** Safe-area padding shared by every face. */
const PAGE_PAD = `${FACE_INSET_CQW}cqw`;

function CircleMedia({ media, size }: { media: FaceImage; size: string }) {
  const [broken, setBroken] = useState(false);
  const box = { width: size, height: size };

  // Crests + competition logos (contain) → the SAME engraved whitening the 3D
  // book uses (canvas), so the static poster matches. No art → BTL placeholder.
  if (media.fit === 'contain') {
    const placeholder = (
      <span
        style={box}
        className="grid shrink-0 place-items-center rounded-lg bg-white/[0.05] ring-1 ring-white/10"
      >
        <Mark className="h-1/2 w-auto" />
      </span>
    );
    if (media.url) {
      return (
        <WhitenedLogo
          url={media.url}
          className="shrink-0 object-contain"
          style={box}
          fallback={placeholder}
        />
      );
    }
    return placeholder;
  }

  // Photos + avatars (cover) → a circular portrait.
  if (media.url && !broken) {
    return (
      <span
        style={{ ...box, background: media.tint ?? 'var(--color-grey-200, #151515)' }}
        className="grid shrink-0 place-items-center overflow-hidden rounded-full ring-1 ring-white/12"
      >
        <img
          src={media.url}
          alt=""
          loading="eager"
          onError={() => setBroken(true)}
          className="size-full object-cover"
        />
      </span>
    );
  }
  return (
    <span
      style={{
        ...box,
        fontSize: `calc(${size} * 0.36)`,
        background: media.tint ?? 'var(--color-grey-200, #151515)',
      }}
      className="grid shrink-0 place-items-center rounded-full font-bold text-white ring-1 ring-white/12"
    >
      {media.monogram}
    </span>
  );
}

const LOGO_CELL = cq(COVER_LOGO_CQW, 24);

/** A full-colour crest on a small light plate (same as the canvas cover), or the fallback. */
function CrestPlate({
  url,
  part,
  box,
  fallback,
}: {
  url: string;
  part: 'club' | 'league';
  box: React.CSSProperties;
  fallback: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span data-part={part}>{fallback}</span>;
  return (
    <span
      data-part={part}
      style={box}
      className="grid place-items-center rounded-[20%] bg-white/[0.94]"
    >
      <img
        src={url}
        alt=""
        loading="eager"
        onError={() => setFailed(true)}
        className="size-[78%] object-contain"
      />
    </span>
  );
}

/** A full-colour crest/logo on a light plate, or a bare white monogram — cover grids. */
function BareLogo({ media, part }: { media: FaceImage; part: 'club' | 'league' }) {
  const box = { width: LOGO_CELL, height: LOGO_CELL };
  const monogram = (
    <span
      style={{
        ...box,
        fontSize: `calc(${LOGO_CELL} * 0.4)`,
        textShadow: '0 1px 4px rgba(0,0,0,0.6)',
      }}
      className="grid place-items-center font-bold text-white"
    >
      {media.monogram}
    </span>
  );
  if (!media.url) return <span data-part={part}>{monogram}</span>;
  return <CrestPlate url={media.url} part={part} box={box} fallback={monogram} />;
}

/** Stable keys for a list of images: the url (or monogram), suffixed when repeated. */
function imageKeys(items: FaceImage[]): string[] {
  const seen = new Map<string, number>();
  return items.map((m) => {
    const base = m.url ?? `m:${m.monogram}`;
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n ? `${base}#${n}` : base;
  });
}

/** Up to four logos in a right-aligned 2-column grid. */
function LogoGrid({ items, part }: { items: FaceImage[]; part: 'club' | 'league' }) {
  const list = items.slice(0, 4);
  const keys = imageKeys(list);
  return (
    <div style={{ gap: cq(COVER_LOGO_GAP_CQW) }} className="grid grid-cols-2 justify-items-end">
      {list.map((m, i) => (
        <BareLogo key={keys[i]} media={m} part={part} />
      ))}
    </div>
  );
}

function coverStyle(t?: CoverTransform): React.CSSProperties {
  if (!t) return {};
  return {
    transform: `scale(${t.scale}) translate(${t.x * 24}%, ${t.y * 24}%)`,
    transformOrigin: 'center',
  };
}

const pad2 = (n: number) => String(n).padStart(2, '0');

function Doodle() {
  return (
    <img
      src="/textures/mag-doodle.png"
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 size-full object-cover opacity-50"
    />
  );
}

/** The wordmark cluster shared by the cover and the back: mark, name, kicker, date. */
function Masthead({ kicker, date }: { kicker?: string; date?: string }) {
  return (
    <div>
      <div style={{ gap: cq(1.1) }} className="flex items-start">
        <Mark style={{ height: cq(4.7, 22), marginTop: cq(0.3) }} className="w-auto" />
        <span
          style={{ fontSize: cq(3.5, 15) }}
          className="font-sans leading-[0.92] font-extrabold lowercase"
        >
          breaking
          <br />
          the lines
        </span>
      </div>
      {kicker ? (
        <p
          style={{ marginTop: cq(1.4), fontSize: cq(1.6, 9), letterSpacing: '0.22em' }}
          className="text-left font-sans font-medium text-white uppercase"
        >
          {kicker}
        </p>
      ) : null}
      {date ? (
        <p
          style={{ marginTop: cq(0.5), fontSize: cq(1.6, 9), letterSpacing: '0.16em' }}
          className="text-left font-sans font-medium text-white/60 uppercase"
        >
          {date}
        </p>
      ) : null}
    </div>
  );
}

/** Tone of an inner page (grey-100), with the soft top light the canvas pages carry. */
const PAGE_TONE =
  'bg-[radial-gradient(120%_80%_at_50%_-10%,rgba(60,60,66,0.45),var(--color-grey-100,#1f1f1f)_72%)] bg-grey-100';

export interface FaceDOMProps {
  spec: FaceSpec;
  headingFont: HeadingFont;
  /**
   * Opt in to animation hooks on the cover: the handle is one `<span data-part="char">`
   * per character and the cover line one `<span data-part="word">` per word. Off by
   * default, so the text stays a single node for readers and screen readers.
   */
  splitText?: boolean;
}

export function FaceDOM({ spec, headingFont, splitText = false }: FaceDOMProps) {
  // The outer box is the size container; the face fills it. cqw units inside
  // resolve against the page width, not the viewport.
  return (
    <div style={{ containerType: 'inline-size' }} className="size-full">
      <FaceBody spec={spec} headingFont={headingFont} splitText={splitText} />
    </div>
  );
}

function QuoteBody({
  body,
  headingClass: hc,
}: {
  body: Extract<Extract<FaceSpec, { kind: 'content' }>['body'], { type: 'quote' }>;
  headingClass: string;
}) {
  const text = clampQuoteText(body.text);
  const media: FaceImage = body.avatar ?? { url: null, monogram: body.authorName.slice(0, 1) };
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-center">
      <p
        data-slot="face-quote-text"
        style={{ fontSize: cq(quoteSizeCqw(text)) }}
        className={`${hc} leading-[1.14] font-bold tracking-tight text-balance break-words text-white`}
      >
        {text}
      </p>
      <div style={{ marginTop: cq(5), gap: cq(2.2) }} className="flex items-center">
        <CircleMedia media={{ ...media, fit: 'cover' }} size={cq(8.2, 28)} />
        <div className="min-w-0">
          <p
            style={{ fontSize: cq(3.4, 12) }}
            className="truncate font-sans leading-tight font-bold text-white"
          >
            {body.authorName}
          </p>
          <p style={{ fontSize: cq(2.7, 10) }} className="text-grey-500 truncate font-sans">
            @{body.handle}
            {body.date ? ` \u00b7 ${body.date}` : ''}
          </p>
        </div>
      </div>
    </div>
  );
}

function CoverStamp({ stamp }: { stamp: NonNullable<CoverFaceSpec['stamp']> }) {
  return (
    <span
      data-part="stamp"
      style={{
        padding: `${cq(T.stampPadY)} ${cq(T.stampPadX)}`,
        borderWidth: cq(T.stampBorder),
        transform: `rotate(${STAMP_ROTATE_DEG}deg)`,
        borderRadius: cq(0.8),
      }}
      className="flex shrink-0 flex-col items-center border-solid border-red-100 text-red-100"
    >
      <span
        style={{ fontSize: cq(T.stampLabel), lineHeight: 1, letterSpacing: '0.2em' }}
        className="font-sans font-bold whitespace-nowrap uppercase"
      >
        {stamp.label}
      </span>
      <span
        style={{ fontSize: cq(T.stampValue), lineHeight: 1, marginTop: cq(0.7) }}
        className="font-sans font-bold whitespace-nowrap"
      >
        {stamp.value}
      </span>
    </span>
  );
}

function CoverBody({
  spec,
  hc,
  padStyle,
  splitText,
}: {
  spec: CoverFaceSpec;
  hc: string;
  padStyle: React.CSSProperties;
  splitText: boolean;
}) {
  const line = spec.coverLine ? clampCoverLine(spec.coverLine) : '';
  const columnCqw = coverColumnWidthCqw(spec.leagues?.length ?? 0);
  const avatars = spec.byline?.avatars.slice(0, BYLINE_MAX_AVATARS) ?? [];
  const avatarKeys = imageKeys(avatars);
  const byText = spec.byline ? bylineText(spec.byline.handles) : '';
  return (
    <div
      style={padStyle}
      className="relative isolate flex h-full w-full flex-col justify-between overflow-hidden bg-black text-white"
    >
      {spec.coverImage ? (
        <img
          src={spec.coverImage.url}
          alt=""
          style={coverStyle(spec.coverImage.transform)}
          className="absolute inset-0 -z-20 size-full object-cover"
          data-part="photo"
        />
      ) : (
        <>
          <div aria-hidden="true" className={`absolute inset-0 -z-20 ${PAGE_TONE}`} />
          <img
            src="/textures/mag-doodle.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-20 size-full object-cover opacity-50"
          />
        </>
      )}
      {/* Darker overlay: whole-page darken + top/bottom gradients. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-black/35" />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-1/3 bg-gradient-to-b from-black/60 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-black/95 to-transparent"
      />

      {/* Darker overlay: whole-page darken + top/bottom gradients. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-black/35" />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-1/3 bg-gradient-to-b from-black/60 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-black/95 to-transparent"
      />

      {/* Top row: wordmark cluster (left) · clubs (right). */}
      <div className="flex items-start justify-between">
        <Masthead kicker={spec.kicker} date={spec.date} />
        {spec.clubs?.length ? <LogoGrid items={spec.clubs} part="club" /> : null}
      </div>

      {/* Bottom row: text column (left) · leagues (right). */}
      <div style={{ gap: cq(COVER_COLUMN_GAP_CQW) }} className="flex items-end justify-between">
        <div style={{ width: `${columnCqw}cqw` }} className="flex min-w-0 flex-col">
          {line ? (
            <p
              data-part="line"
              style={{
                fontSize: cq(coverLineSizeCqw(line, columnCqw)),
                lineHeight: T.lhLine,
                marginBottom: cq(T.gapBelowLine),
                textShadow: '0 1px 12px rgba(0,0,0,0.5)',
              }}
              className={`${hc} line-clamp-3 font-bold tracking-tight text-white`}
            >
              {splitText
                ? line.split(' ').map((w, i) => (
                    <span key={`${i}:${w}`} data-part="word" className="inline-block">
                      {w}
                      {i < line.split(' ').length - 1 ? '\u00a0' : ''}
                    </span>
                  ))
                : line}
            </p>
          ) : null}

          {spec.thisWeek || spec.stamp ? (
            <div
              style={{ gap: cq(T.stampGap), marginBottom: cq(T.gapBelowWeek) }}
              className="flex items-end justify-between"
            >
              {spec.thisWeek ? (
                <div data-part="week" className="min-w-0 flex-1">
                  <p
                    style={{
                      fontSize: cq(T.weekLabel),
                      lineHeight: T.lhLabel,
                      letterSpacing: '0.22em',
                    }}
                    className="font-sans font-bold text-red-100 uppercase"
                  >
                    {spec.thisWeek.label ?? 'This week'}
                  </p>
                  <p
                    style={{
                      fontSize: cq(T.fixture),
                      lineHeight: T.lhFixture,
                      marginTop: cq(0.8),
                    }}
                    className="font-sans font-bold text-white"
                  >
                    {spec.thisWeek.fixture}
                  </p>
                  <p
                    style={{
                      fontSize: cq(T.kickoff),
                      lineHeight: T.lhKickoff,
                      marginTop: cq(0.5),
                    }}
                    className="font-sans font-medium text-white/70"
                  >
                    {spec.thisWeek.kickoff}
                  </p>
                </div>
              ) : (
                <span className="flex-1" />
              )}
              {spec.stamp ? <CoverStamp stamp={spec.stamp} /> : null}
            </div>
          ) : null}

          {byText ? (
            <p
              data-part="byline"
              style={{ gap: cq(T.bylineGap), marginBottom: cq(T.gapBelowByline) }}
              className="flex items-center font-sans font-semibold text-white/85"
            >
              {avatars.length ? (
                <span className="flex shrink-0">
                  {avatars.map((m, i) => (
                    <span
                      key={avatarKeys[i]}
                      data-part="avatar"
                      style={{ marginLeft: i ? `-${T.avatarOverlap}cqw` : 0 }}
                      className="flex"
                    >
                      <CircleMedia media={{ ...m, fit: 'cover' }} size={cq(T.avatar)} />
                    </span>
                  ))}
                </span>
              ) : null}
              <span
                style={{ fontSize: cq(T.bylineText), lineHeight: T.lhLabel }}
                className="min-w-0"
              >
                {byText}
              </span>
            </p>
          ) : null}

          <p
            data-part="handle"
            style={{ fontSize: cq(T.handle, 11) }}
            className={`min-w-0 truncate ${hc} leading-none font-bold tracking-wide text-white uppercase`}
          >
            {splitText
              ? [...spec.handle].map((c, i) => (
                  <span key={i} data-part="char" className="inline-block">
                    {c}
                  </span>
                ))
              : spec.handle}
          </p>
        </div>
        {spec.leagues?.length ? <LogoGrid items={spec.leagues} part="league" /> : null}
      </div>
    </div>
  );
}

function FaceBody({
  spec,
  headingFont,
  splitText,
}: {
  spec: FaceSpec;
  headingFont: HeadingFont;
  splitText: boolean;
}) {
  const hc = headingClass(headingFont);
  const padStyle = { padding: PAGE_PAD };

  if (spec.kind === 'cover') {
    return <CoverBody spec={spec} hc={hc} padStyle={padStyle} splitText={splitText} />;
  }

  if (spec.kind === 'photo') {
    return (
      <div
        style={padStyle}
        className="relative isolate flex h-full w-full flex-col justify-end overflow-hidden bg-black text-white"
      >
        <img src={spec.url} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
        {spec.eyebrow ? (
          <p
            style={{ fontSize: cq(2.5, 10), letterSpacing: '0.18em' }}
            className="font-sans font-bold text-red-100 uppercase"
          >
            {spec.eyebrow}
          </p>
        ) : null}
        {spec.caption ? (
          <p
            style={{ fontSize: cq(5.5, 18), marginTop: cq(0.8) }}
            className={`${hc} leading-tight font-bold tracking-tight text-balance text-white`}
          >
            {spec.caption}
          </p>
        ) : null}
      </div>
    );
  }

  if (spec.kind === 'back') {
    return (
      <div
        style={padStyle}
        className={`relative isolate flex h-full w-full flex-col justify-between overflow-hidden text-white ${PAGE_TONE}`}
      >
        <Doodle />
        {/* Top-left cluster — matches the cover. */}
        <Masthead kicker={spec.kicker} date={spec.date} />
        {/* Closing copy + red CTA. Wraps inside the safe area, never nowrap. */}
        <div className="flex min-w-0 flex-col">
          <p
            style={{ fontSize: cq(5.7, 18) }}
            className={`${hc} leading-tight font-bold tracking-tight text-balance text-white`}
          >
            {spec.line}
          </p>
          {spec.ctaLead || spec.ctaAccent ? (
            <p
              style={{ marginTop: cq(5), fontSize: cq(3.7, 13) }}
              className="font-sans font-bold text-balance text-white"
            >
              {spec.ctaLead ? `${spec.ctaLead} ` : ''}
              {spec.ctaAccent ? <span className="text-red-100">{spec.ctaAccent}</span> : null}
            </p>
          ) : null}
        </div>
        {spec.colophon ? (
          <p style={{ fontSize: cq(2.1, 9) }} className="text-grey-500 font-sans font-medium">
            {spec.colophon}
          </p>
        ) : null}
      </div>
    );
  }

  // content
  return (
    <div
      style={padStyle}
      className={`relative isolate flex h-full w-full flex-col overflow-hidden text-white ${PAGE_TONE}`}
    >
      <Doodle />
      <p
        style={{ fontSize: cq(2.5, 10), letterSpacing: '0.18em' }}
        className="font-sans font-bold text-red-100 uppercase"
      >
        {spec.eyebrow}
      </p>
      {spec.heading ? (
        <h2
          style={{ marginTop: cq(1.2), fontSize: cq(5.9, 18) }}
          className={`${hc} leading-tight font-bold tracking-tight text-balance text-white`}
        >
          {spec.heading}
        </h2>
      ) : null}
      <div style={{ marginTop: cq(4) }} className="flex min-h-0 flex-1 flex-col">
        {spec.body.type === 'quote' ? (
          <QuoteBody body={spec.body} headingClass={hc} />
        ) : spec.body.type === 'list' ? (
          <div style={{ gap: cq(3) }} className="flex flex-col">
            {spec.body.items.slice(0, 6).map((it, i) => (
              <div key={i} style={{ gap: cq(2.6) }} className="flex items-center">
                <CircleMedia media={it.media} size={cq(8.6, 28)} />
                <div className="min-w-0">
                  <p
                    style={{ fontSize: cq(3.7, 13) }}
                    className="truncate font-sans leading-tight font-bold text-white"
                  >
                    {it.name}
                  </p>
                  {it.secondary ? (
                    <p
                      style={{ fontSize: cq(2.7, 10) }}
                      className="text-grey-500 truncate font-sans"
                    >
                      {it.secondary}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            className={`flex min-h-0 flex-1 flex-col ${
              spec.body.align === 'top'
                ? 'justify-start'
                : spec.body.align === 'bottom'
                  ? 'justify-end'
                  : 'justify-center'
            }`}
          >
            {/* Sized so the longest word fits one line: it wraps between words
                only, never inside one. */}
            <p
              style={{ fontSize: cq(statSizeCqw(spec.body.big, spec.body.unit)) }}
              className={`${hc} leading-[0.95] font-bold tracking-tight text-white`}
            >
              {spec.body.big}
              {spec.body.unit ? (
                <span className="text-grey-500 align-baseline text-[0.34em] font-semibold">
                  {' '}
                  {spec.body.unit}
                </span>
              ) : null}
            </p>
            {spec.body.caption ? (
              <p
                style={{ marginTop: cq(3.5), fontSize: cq(3.1, 12) }}
                className="text-grey-500 font-sans leading-relaxed text-pretty"
              >
                {spec.body.caption}
              </p>
            ) : null}
          </div>
        )}
      </div>
      {spec.folio != null ? (
        <p
          style={{ marginTop: cq(2.4), fontSize: cq(2.1, 9) }}
          className="text-grey-500 font-sans font-medium tabular-nums"
        >
          {pad2(spec.folio)}
        </p>
      ) : null}
    </div>
  );
}
