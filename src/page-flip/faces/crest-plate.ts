// The small plate every crest and competition logo sits on in the faces. One
// definition for the DOM (`FaceDOM`) and the canvas (`drawFaceCanvas`) renderers,
// so the static page and the 3D texture match.
//
// The tone follows the mark: `white` for coloured or dark marks, `grey` for white
// marks (the Premier League lion, the white Ligue 1 mark) that would vanish on
// white. The same two tones the platform's FootballCrest plates use; the platform
// owns the list of light marks and passes the tone down on `FaceImage.plate`.

export type CrestPlateTone = 'white' | 'grey';

/** Plate fill per tone: 94% white, or grey-500 (#807c7c) at the same opacity. */
export const CREST_PLATE_FILL: Record<CrestPlateTone, string> = {
  white: 'rgba(255,255,255,0.94)',
  grey: 'rgba(128,124,124,0.94)',
};

/** Plate corner radius as a share of its side. */
export const CREST_PLATE_RADIUS = 0.2;

/** The crest's share of the plate side. */
export const CREST_PLATE_INNER = 0.78;
