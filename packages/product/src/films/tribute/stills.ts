import { staticFile } from 'remotion';

/**
 * The tribute ad's generated cinematic stills (cut 2, 2026-10-12). Mustafa: no video generations (too
 * expensive), image generations are fine. Higgsfield "Cinema Studio Image 2.5", 16:9, 2k (2752×1536),
 * 2 credits each. No people, no hands, no text or logos in any of them (the house rule: never invented
 * imagery of people). public/tribute is git-ignored; re-download a still from its job id in Higgsfield, or
 * from out/tribute-stills-png on this Mac, then `ffmpeg -i <name>.png -q:v 2 public/tribute/<name>.jpg`.
 *
 * Every still is 2752×1536, so a cover-fit at 1920×1080 leaves about 43% extra width for push-ins.
 * Where the frame is dark (`dark`) a line can sit straight on it; elsewhere darken or blur behind the type.
 */
export type Still = { src: string; job: string; what: string; dark: boolean };

const s = (name: string, job: string, what: string, dark = true): Still => ({ src: staticFile(`tribute/${name}.jpg`), job, what, dark });

export const STILLS = {
  lens: s('lens', 'fd02beec-b25d-4732-89ac-575da26b4084', 'cinema lens macro, concentric reflections, one small blue glint at the centre'),
  mic: s('mic', 'df5abb37-240a-449d-8936-44bfacc232e5', 'studio microphone under one warm spotlight, dust in the beam, right of centre'),
  pen: s('pen', 'f77b9f7c-19e5-4224-81a7-6d3597e6a930', 'fountain pen nib with a bead of ink, about to touch a blank white sheet'),
  paint: s('paint', 'b68be77f-b738-455c-bdf8-b6e3372c5732', 'brush loaded with cobalt-blue paint, a drop falling onto a white canvas (bright studio)', false),
  ink: s('ink', '3d91d4f9-7975-46ec-97ee-2a342f05663e', 'a drop of blue ink blooming in water on pure black: the idea'),
  lamp: s('lamp', 'a5e783a1-0dc2-47d8-8438-302e72eea073', 'desk lamp over an open blank notebook and a pencil at night'),
  strings: s('strings', '8022d1bb-5ab5-4124-9add-f532ae1b05e5', 'guitar strings over a fretboard, warm rim light, diagonal'),
  phone: s('phone', '821c2005-16a6-46bd-ac44-8ab7141f37c3', 'phone on a tripod in a ring light, an empty stool, a home studio (mid-tone)', false),
  film: s('film', '39906e07-84da-48b2-aec3-e4168916747b', '35 mm film negatives on wood, warm amber'),
  servers: s('servers', '41a8596d-8f35-4b19-800c-a2286f9d5cef', 'endless symmetrical corridor of server racks, cold white and blue LEDs'),
  robots: s('robots', 'ffb4a2cb-dbf5-4a95-99ed-7407eba4a64c', 'two rows of identical orange robot arms, each holding the same grey panel (mid-tone)', false),
  screens: s('screens', '411825c8-dac2-413f-a326-0f7168a7cace', 'a wall of hundreds of identical monitors showing the same grey (flat, light grey)', false),
  conveyor: s('conveyor', 'fd8f4e84-70dd-4910-9ad7-57ccc8e19a1b', 'conveyor of identical blank white cards into the distance (mid-tone)', false),
  lights: s('lights', '054cdbd5-6c2c-469e-a972-c8a7832a64fa', 'a row of studio lights switching on through haze, beams and flares'),
  dawn: s('dawn', '2df73243-8128-4368-be03-fb1437d7961c', 'dawn light into a quiet studio, a desk with a camera and a laptop, a pale wall above (light)', false),
  chair: s('chair', '4787afd8-c386-4fc4-89ff-b7192745915a', 'an empty wooden chair in a daylit concrete studio, a camera on a tripod waiting in the left foreground (mid-tone)', false),
  director: s('director', 'a24314f3-296f-4bc3-8f54-5ad2107df9f7', 'an empty director’s chair in a creator studio, a ring light and a phone on a tripod in the foreground (mid-tone)', false),
} as const;

export type StillName = keyof typeof STILLS;
