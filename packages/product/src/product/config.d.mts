export type ProductConfig = {
  product: { name: string; audience: string; description: string; url: string };
  brand: { background: string; textColor: string; mutedColor: string; accent: string; fontFamily: string; logo: string | null };
  video: {
    hook: string; featureHeadline: string; featureDescription: string; featureImage: string | null;
    proof: { text: string; source: string; checkedAt: string } | null;
    cta: string; locale: string; direction: 'ltr' | 'rtl'; secondsPerBeat: number;
  };
};
export type ProductBeat = { id: string; headline: string; detail: string; image: string | null; start: number; frames: number };
export function parseProduct(raw: unknown): ProductConfig;
export function buildBeats(raw: unknown, fps?: number): ProductBeat[];
