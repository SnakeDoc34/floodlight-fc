import { ALGORITHM_VERSION, CONCEPT_IDS, SCHEMA_VERSION } from './scienceCup/schema.js';

const DAY_MS = 86400000;
const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];

function addDaysIso(isoOrMs, days) {
  return new Date(new Date(isoOrMs).getTime() + days * DAY_MS).toISOString();
}

export function createMasteryRecord(conceptId, now = new Date().toISOString()) {
  return {
    schema_version: SCHEMA_VERSION,
    concept_id: conceptId,
    state: 'introduced',
    evidence_count: 0,
    distinct_variants: 0,
    variant_ids: [],
    last_independent_success: null,
    next_due: now,
    delayed_successes: 0,
    algorithm_version: ALGORITHM_VERSION,
    unassisted_correct: 0,
    interval_index: 0,
    updated_at: now,
  };
}

export function createInitialMasteryMap(now = new Date().toISOString()) {
  return Object.fromEntries(CONCEPT_IDS.map((id) => [id, createMasteryRecord(id, now)]));
}

export function recordConceptMastery(prevMap, conceptIds, {
  questionId,
  firstAttempt = true,
  correct = false,
  hinted = false,
  now = new Date().toISOString(),
} = {}) {
  const next = { ...prevMap };
  for (const conceptId of conceptIds) {
    const rec = {
      ...(next[conceptId] || createMasteryRecord(conceptId, now)),
      variant_ids: [...(next[conceptId]?.variant_ids || [])],
    };
    rec.evidence_count += 1;
    rec.updated_at = now;
    const independent = Boolean(firstAttempt && !hinted);
    if (!independent) {
      next[conceptId] = rec;
      continue;
    }
    if (correct) {
      rec.unassisted_correct += 1;
      if (questionId && !rec.variant_ids.includes(questionId)) rec.variant_ids.push(questionId);
      rec.distinct_variants = rec.variant_ids.length;
      const prevSuccess = rec.last_independent_success;
      rec.last_independent_success = now;
      rec.interval_index = Math.min(INTERVAL_DAYS.length - 1, (rec.interval_index || 0) + 1);
      rec.next_due = addDaysIso(now, INTERVAL_DAYS[rec.interval_index]);
      if (rec.state === 'mastered' && prevSuccess && (new Date(now) - new Date(prevSuccess)) / DAY_MS >= 14) {
        rec.state = 'retained';
        rec.delayed_successes += 1;
      } else if (rec.unassisted_correct >= 3 && rec.distinct_variants >= 2) {
        rec.state = 'mastered';
      } else if (rec.unassisted_correct >= 1) {
        rec.state = rec.unassisted_correct >= 2 ? 'practiced' : 'learning';
      }
    } else {
      rec.interval_index = 0;
      rec.next_due = addDaysIso(now, 1);
      if (rec.state === 'introduced') rec.state = 'learning';
      if (rec.state === 'mastered' || rec.state === 'retained') rec.state = 'practiced';
    }
    next[conceptId] = rec;
  }
  return next;
}

export function isConceptMastered(record) {
  return record && (record.state === 'mastered' || record.state === 'retained' || record.unassisted_correct >= 2);
}

export function exportMastery(record) {
  if (!record) return null;
  return {
    schema_version: record.schema_version || SCHEMA_VERSION,
    concept_id: record.concept_id,
    state: record.state,
    evidence_count: record.evidence_count,
    distinct_variants: record.distinct_variants,
    last_independent_success: record.last_independent_success,
    next_due: record.next_due,
    delayed_successes: record.delayed_successes,
    algorithm_version: record.algorithm_version || ALGORITHM_VERSION,
  };
}
