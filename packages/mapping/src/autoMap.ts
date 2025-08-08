import type { ObjectSchema, MappingPair, MappingPlan } from '@switcher/types';

function normalize(s: string) {
  return s.toLowerCase().replace(/[_\s]/g, '');
}

function similarity(a: string, b: string): number {
  const na = normalize(a), nb = normalize(b);
  let score = 0;
  if (na === nb) score += 0.8;
  if (na.includes(nb) || nb.includes(na)) score += 0.15;
  if (na[0] === nb[0]) score += 0.05;
  return Math.min(score, 0.98);
}

export function autoMap(source: ObjectSchema, target: ObjectSchema, min=0.5): MappingPlan {
  const pairs: MappingPair[] = [];
  for (const sf of source.fields) {
    let best = { field: '', conf: 0 };
    for (const tf of target.fields) {
      const base = similarity(sf.name, tf.name) + (sf.type === tf.type ? 0.1 : 0);
      if (base > best.conf) best = { field: tf.name, conf: base };
    }
    if (best.conf >= min) pairs.push({ sourceField: sf.name, targetField: best.field, confidence: Number(best.conf.toFixed(2)) });
  }
  return { sourceObject: source.name, targetObject: target.name, pairs };
}
