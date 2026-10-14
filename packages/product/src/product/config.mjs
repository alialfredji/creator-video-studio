const record = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v, label, max) => {
  if (typeof v !== 'string' || !v.trim() || v.length > max) throw new Error(`${label} must be nonempty text, up to ${max} characters.`);
  return v;
};
const color = (v, label) => {
  if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v)) throw new Error(`${label} must be a six-digit hex color.`);
  return v;
};
const asset = (v, label) => {
  if (v === null) return null;
  if (typeof v !== 'string' || !/^products\/[a-z0-9_-]+\/[a-zA-Z0-9_./-]+\.(png|jpe?g|webp|svg)$/i.test(v) || v.split('/').some((s) => !s || s === '.' || s === '..')) {
    throw new Error(`${label} must be null or an image path under public/products/<slug>/ without traversal.`);
  }
  return v;
};

export const parseProduct = (raw) => {
  if (!record(raw) || !record(raw.product) || !record(raw.brand) || !record(raw.video)) throw new Error('Config needs product, brand and video objects.');
  const { product: p, brand: b, video: v } = raw;
  text(p.name, 'product.name', 36); text(p.audience, 'product.audience', 180);
  text(p.description, 'product.description', 110); text(p.url, 'product.url', 60);
  if (!/^(https?:\/\/)?[a-z0-9][^\s]*\.[^\s]+$/i.test(p.url) || /[<>]/.test(p.url)) throw new Error('product.url must be a valid display URL.');
  for (const k of ['background', 'textColor', 'mutedColor', 'accent']) color(b[k], `brand.${k}`);
  text(b.fontFamily, 'brand.fontFamily', 120); asset(b.logo, 'brand.logo');
  text(v.hook, 'video.hook', 64); text(v.featureHeadline, 'video.featureHeadline', 64);
  text(v.featureDescription, 'video.featureDescription', 110); text(v.cta, 'video.cta', 40);
  text(v.locale, 'video.locale', 20);
  if (!['ltr', 'rtl'].includes(v.direction)) throw new Error('video.direction must be ltr or rtl.');
  if (!Number.isFinite(v.secondsPerBeat) || v.secondsPerBeat < 2 || v.secondsPerBeat > 20) throw new Error('video.secondsPerBeat must be between 2 and 20.');
  asset(v.featureImage, 'video.featureImage');
  if (v.proof !== null) {
    if (!record(v.proof)) throw new Error('video.proof must be null or a sourced record.');
    text(v.proof.text, 'video.proof.text', 90); text(v.proof.source, 'video.proof.source', 500);
    if (typeof v.proof.checkedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.proof.checkedAt) || !Number.isFinite(Date.parse(v.proof.checkedAt)) || new Date(v.proof.checkedAt).toISOString().slice(0, 10) !== v.proof.checkedAt) throw new Error('video.proof.checkedAt needs a valid YYYY-MM-DD date.');
  }
  return raw;
};

export const buildBeats = (raw, fps = 30) => {
  const c = parseProduct(raw);
  if (!Number.isFinite(fps) || fps <= 0) throw new Error('fps must be positive.');
  const list = [
    { id: 'hook', headline: c.video.hook, detail: c.product.description, image: null },
    { id: 'feature', headline: c.video.featureHeadline, detail: c.video.featureDescription, image: c.video.featureImage },
    ...(c.video.proof ? [{ id: 'proof', headline: c.video.proof.text, detail: '', image: null }] : []),
    { id: 'close', headline: c.video.cta, detail: c.product.url, image: null },
  ];
  let start = 0;
  return list.map((beat) => {
    // Budget the headline and detail together plus 12 frames for the entrance.
    const readSeconds = Math.max(1.5, 0.4 + (beat.headline.length + beat.detail.length) / 20);
    const frames = Math.max(Math.ceil(c.video.secondsPerBeat * fps), Math.ceil(readSeconds * fps) + Math.ceil(fps * 0.4));
    const result = { ...beat, start, frames };
    start += frames;
    return result;
  });
};
