/**
 * Runs the on-device photo check against a folder of images, for tuning labels.
 * Usage: node scripts/test-photo-check.mjs <folder> [dtype]
 *   dtype: q8 (default, what the browser downloads) or fp32
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AutoProcessor, CLIPVisionModelWithProjection, RawImage } from '@huggingface/transformers';

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(here, '..', 'src', 'ai', 'photoLabelEmbeddings.json'), 'utf8'));
const folder = process.argv[2];
const dtype = process.argv[3] || 'q8';
if (!folder) {
  console.error('Usage: node scripts/test-photo-check.mjs <folder> [q8|fp32]');
  process.exit(1);
}

const processor = await AutoProcessor.from_pretrained(data.model);
const model = await CLIPVisionModelWithProjection.from_pretrained(data.model, { dtype });

for (const file of readdirSync(folder).filter((f) => /\.(jpe?g|png|webp)$/i.test(f))) {
  const image = await RawImage.read(join(folder, file));
  const { image_embeds } = await model(await processor(image));
  const vec = image_embeds.normalize().tolist()[0];

  // Same maths as src/ai/photoCheck.ts: cosine * 100 -> softmax -> sum per group.
  const logits = data.labels.map((l) => 100 * l.embedding.reduce((s, v, i) => s + v * vec[i], 0));
  const max = Math.max(...logits);
  const exps = logits.map((x) => Math.exp(x - max));
  const total = exps.reduce((a, b) => a + b, 0);
  const groups = {};
  data.labels.forEach((l, i) => (groups[l.group] = (groups[l.group] || 0) + exps[i] / total));
  const ranked = Object.entries(groups).sort((a, b) => b[1] - a[1]).slice(0, 3);
  console.log(file.padEnd(34), ranked.map(([g, p]) => `${g} ${(p * 100).toFixed(0)}%`).join(' | '));
}
