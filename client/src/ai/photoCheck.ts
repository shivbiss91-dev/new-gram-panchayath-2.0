/**
 * On-device photo check: tells whether a complaint photo actually shows a civic
 * problem (road, street light, water, drainage, garbage, public facility) or
 * something unrelated (a room, a selfie, food, a screenshot...).
 *
 * Runs entirely in the browser with MobileCLIP (zero-shot image classification),
 * so it also works on the static GitHub Pages build and never uploads the photo.
 * The image model (~23 MB) downloads once on first use and is then cached by the
 * browser. The label text embeddings are pre-computed by
 * scripts/build-photo-labels.mjs, so the text model is never downloaded.
 */
import type { ComplaintCategory } from '../types';
import labelData from './photoLabelEmbeddings.json';

export type NonCivicGroup = 'indoor' | 'person' | 'food' | 'screen' | 'animal' | 'other';
export type PhotoGroup = Exclude<ComplaintCategory, 'Other'> | NonCivicGroup;

export interface PhotoCheckResult {
  /** True when the photo most likely shows a civic issue. */
  isCivic: boolean;
  /** Share of probability on civic groups (0-1). */
  civicScore: number;
  /** Most likely group overall. */
  topGroup: PhotoGroup;
  /** Best civic category for the photo (even if the photo is not civic). */
  suggestedCategory: Exclude<ComplaintCategory, 'Other'>;
  /** Probability of the suggested category (0-1). */
  suggestedScore: number;
  /** Probability per group (0-1), highest first. */
  ranked: { group: PhotoGroup; score: number }[];
}

interface LabelEntry {
  group: PhotoGroup;
  prompt: string;
  embedding: number[];
}

const MODEL_ID = (labelData as { model: string }).model;
const LABELS = (labelData as { labels: LabelEntry[] }).labels;

const CIVIC_GROUPS = new Set<PhotoGroup>([
  'Road Issues',
  'Street Light Problems',
  'Water Supply Issues',
  'Drainage & Sanitation',
  'Waste Management',
  'Public Facilities',
]);

/** Below this civic share the photo is treated as unrelated. Tuned on test photos. */
const CIVIC_THRESHOLD = 0.4;

type Classifier = (image: Blob) => Promise<number[]>;
let classifierPromise: Promise<Classifier> | null = null;

/**
 * Loads the image model once. `onProgress` receives 0-100 while files download.
 * The transformers library itself (~1 MB of JS + WASM runtime) is code-split and
 * only fetched the first time a photo is checked.
 */
function loadClassifier(onProgress?: (percent: number) => void): Promise<Classifier> {
  if (!classifierPromise) {
    classifierPromise = (async () => {
      const { AutoProcessor, CLIPVisionModelWithProjection, RawImage, env } = await import(
        '@huggingface/transformers'
      );
      env.allowLocalModels = false;

      // Download progress: newer library versions send an overall 'progress_total'
      // event; older ones send per-file 'progress' events with loaded/total bytes.
      const files: Record<string, { loaded: number; total: number }> = {};
      const progress_callback = (p: {
        status: string;
        file?: string;
        loaded?: number;
        total?: number;
        progress?: number;
      }) => {
        if (p.status === 'progress_total' && typeof p.progress === 'number' && p.progress > 0) {
          onProgress?.(Math.min(99, Math.round(p.progress)));
        } else if (p.status === 'progress' && p.file && p.total) {
          files[p.file] = { loaded: p.loaded ?? 0, total: p.total };
          const sum = Object.values(files).reduce(
            (acc, f) => ({ loaded: acc.loaded + f.loaded, total: acc.total + f.total }),
            { loaded: 0, total: 0 }
          );
          if (sum.loaded > 0) onProgress?.(Math.min(99, Math.round((sum.loaded / sum.total) * 100)));
        }
      };

      const [processor, model] = await Promise.all([
        AutoProcessor.from_pretrained(MODEL_ID, { progress_callback }),
        // fp16 matches full-precision accuracy at half the size; the 8-bit
        // quantized model misclassifies almost everything, so it is not used.
        CLIPVisionModelWithProjection.from_pretrained(MODEL_ID, { dtype: 'fp16', progress_callback }),
      ]);
      onProgress?.(100);

      return async (blob: Blob) => {
        const image = await RawImage.fromBlob(blob);
        const inputs = await processor(image);
        const { image_embeds } = await model(inputs);
        return (image_embeds.normalize().tolist() as number[][])[0];
      };
    })().catch((err) => {
      classifierPromise = null; // allow a retry after a network failure
      throw err;
    });
  }
  return classifierPromise;
}

/** Same maths as scripts/test-photo-check.mjs: cosine x100 -> softmax -> sum per group. */
function scoreEmbedding(vec: number[]): PhotoCheckResult {
  const logits = LABELS.map((l) => 100 * l.embedding.reduce((sum, v, i) => sum + v * vec[i], 0));
  const max = Math.max(...logits);
  const exps = logits.map((x) => Math.exp(x - max));
  const total = exps.reduce((a, b) => a + b, 0);

  const groups = new Map<PhotoGroup, number>();
  LABELS.forEach((l, i) => groups.set(l.group, (groups.get(l.group) ?? 0) + exps[i] / total));

  const ranked = [...groups.entries()]
    .map(([group, score]) => ({ group, score }))
    .sort((a, b) => b.score - a.score);

  const civic = ranked.filter((r) => CIVIC_GROUPS.has(r.group));
  const civicScore = civic.reduce((s, r) => s + r.score, 0);

  return {
    isCivic: civicScore >= CIVIC_THRESHOLD,
    civicScore,
    topGroup: ranked[0].group,
    suggestedCategory: civic[0].group as Exclude<ComplaintCategory, 'Other'>,
    suggestedScore: civic[0].score,
    ranked,
  };
}

export async function checkPhoto(
  file: Blob,
  onProgress?: (percent: number) => void
): Promise<PhotoCheckResult> {
  const classify = await loadClassifier(onProgress);
  return scoreEmbedding(await classify(file));
}

/**
 * Does the photo fit the category the citizen picked?
 * 'Other' accepts any civic photo. A category fits when it is the best match or
 * still has a meaningful share (photos often show a road AND a drain, etc.).
 */
export function photoMatchesCategory(result: PhotoCheckResult, category: ComplaintCategory): boolean {
  if (!result.isCivic) return false;
  if (category === 'Other') return true;
  const score = result.ranked.find((r) => r.group === category)?.score ?? 0;
  return result.suggestedCategory === category || score >= 0.2;
}
