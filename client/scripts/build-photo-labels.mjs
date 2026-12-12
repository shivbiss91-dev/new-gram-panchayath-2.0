/**
 * Pre-computes MobileCLIP text embeddings for the photo-check labels, so the
 * browser only has to download the small image model (~12 MB) instead of the
 * text model too (~43 MB).
 *
 * Run after changing any label:   node scripts/build-photo-labels.mjs
 * Output: src/ai/photoLabelEmbeddings.json
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AutoTokenizer, CLIPTextModelWithProjection } from '@huggingface/transformers';

const MODEL_ID = 'Xenova/mobileclip_s0';
const here = dirname(fileURLToPath(import.meta.url));
const outFile = join(here, '..', 'src', 'ai', 'photoLabelEmbeddings.json');

/**
 * group: a complaint category (stored English value) or a non-civic group.
 * Several prompts per group make recognition more robust; scores are summed per group.
 */
const LABELS = [
  // ---- Civic categories ----
  { group: 'Road Issues', prompt: 'a photo of a damaged road with potholes' },
  { group: 'Road Issues', prompt: 'a photo of a broken, cracked asphalt road' },
  { group: 'Road Issues', prompt: 'a photo of a muddy village road with puddles' },
  { group: 'Road Issues', prompt: 'a photo of a street or road' },
  { group: 'Street Light Problems', prompt: 'a photo of a street light pole' },
  { group: 'Street Light Problems', prompt: 'a photo of a broken street lamp on a pole' },
  { group: 'Street Light Problems', prompt: 'a photo of a dark street at night without lights' },
  { group: 'Water Supply Issues', prompt: 'a photo of a leaking water pipe' },
  { group: 'Water Supply Issues', prompt: 'a photo of a burst pipe spraying water' },
  { group: 'Water Supply Issues', prompt: 'a photo of a public water tap or water tank' },
  { group: 'Water Supply Issues', prompt: 'a photo of dirty muddy drinking water' },
  { group: 'Drainage & Sanitation', prompt: 'a photo of a blocked drain or open sewer' },
  { group: 'Drainage & Sanitation', prompt: 'a photo of dirty water overflowing from a gutter' },
  { group: 'Drainage & Sanitation', prompt: 'a photo of a flooded street with stagnant water' },
  { group: 'Waste Management', prompt: 'a photo of garbage dumped on the street' },
  { group: 'Waste Management', prompt: 'a photo of a pile of rubbish and plastic waste' },
  { group: 'Waste Management', prompt: 'a photo of an overflowing garbage bin' },
  { group: 'Public Facilities', prompt: 'a photo of a damaged public building or school' },
  { group: 'Public Facilities', prompt: 'a photo of a broken bench or playground in a park' },
  { group: 'Public Facilities', prompt: 'a photo of a public toilet' },
  { group: 'Public Facilities', prompt: 'a photo of a village hand pump' },

  // ---- Not civic issues ----
  { group: 'indoor', prompt: 'a photo of the inside of a room' },
  { group: 'indoor', prompt: 'a photo of a bedroom with a bed' },
  { group: 'indoor', prompt: 'a photo of a living room with a sofa' },
  { group: 'indoor', prompt: 'a photo of a kitchen' },
  { group: 'indoor', prompt: 'a photo of an office desk with a computer' },
  { group: 'person', prompt: 'a selfie of a person' },
  { group: 'person', prompt: 'a portrait photo of a person' },
  { group: 'person', prompt: 'a group photo of people smiling' },
  { group: 'food', prompt: 'a photo of food on a plate' },
  { group: 'screen', prompt: 'a screenshot of a phone screen' },
  { group: 'screen', prompt: 'a photo of a document or printed text' },
  { group: 'animal', prompt: 'a close-up photo of a pet cat or dog' },
  { group: 'other', prompt: 'a cartoon or drawing' },
  { group: 'other', prompt: 'a photo of a landscape with sky and mountains' },
];

console.log(`Loading ${MODEL_ID} text model...`);
const tokenizer = await AutoTokenizer.from_pretrained(MODEL_ID);
const textModel = await CLIPTextModelWithProjection.from_pretrained(MODEL_ID, { dtype: 'fp32' });

const inputs = tokenizer(LABELS.map((l) => l.prompt), { padding: 'max_length', truncation: true });
const { text_embeds } = await textModel(inputs);
const embeddings = text_embeds.normalize().tolist();

const round = (n) => Math.round(n * 1e5) / 1e5;
const output = {
  model: MODEL_ID,
  generated: new Date().toISOString().slice(0, 10),
  labels: LABELS.map((l, i) => ({ ...l, embedding: embeddings[i].map(round) })),
};

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, JSON.stringify(output));
console.log(`Wrote ${LABELS.length} label embeddings (${embeddings[0].length} dims) to ${outFile}`);
