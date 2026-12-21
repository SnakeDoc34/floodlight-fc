import { CONCEPTS } from '../src/data/scienceCup/concepts.js';
import { SCIENCE_QUESTIONS } from '../src/data/scienceCup/questions.js';
import { SPECIMEN_CARDS } from '../src/data/scienceCup/specimenCards.js';
import { STORY_SKELETONS, storyCoverageOk } from '../src/data/scienceCup/storySkeletons.js';
import {
  BANNED_CHILD_FACING_TERMS,
  CONCEPT_IDS,
  SCHEMA_VERSION,
} from '../src/data/scienceCup/schema.js';
import { createMasteryRecord } from '../src/data/mastery.js';

const errors = [];
const conceptSet = new Set(CONCEPT_IDS);

function childFacingText() {
  const chunks = [];
  for (const q of SCIENCE_QUESTIONS) {
    chunks.push(q.stem, q.explanation, q.hint, ...q.options.map((o) => o.text));
  }
  for (const card of SPECIMEN_CARDS) chunks.push(card.title, card.fact);
  for (const slot of STORY_SKELETONS) {
    chunks.push(slot.title, slot.scene, slot.callout, slot.check.prompt, slot.check.answer);
  }
  return chunks.join('\n').toLowerCase();
}

if (CONCEPTS.length !== 11) errors.push(`Expected 11 concepts, found ${CONCEPTS.length}`);
for (const concept of CONCEPTS) {
  for (const field of ['concept_id', 'subject', 'objective', 'prerequisites', 'version']) {
    if (concept[field] === undefined) errors.push(`Concept missing ${field}: ${concept.concept_id}`);
  }
  if (concept.schema_version !== SCHEMA_VERSION) errors.push(`Concept schema_version mismatch: ${concept.concept_id}`);
  if (concept.subject !== 'science') errors.push(`Concept subject must be science: ${concept.concept_id}`);
  if (!Array.isArray(concept.prerequisites)) errors.push(`Concept prerequisites must be []: ${concept.concept_id}`);
  if (!/^\d{4}-\d{2}-\d{2}T/.test(concept.updated_at || '')) errors.push(`Concept missing UTC timestamp: ${concept.concept_id}`);
}

if (SCIENCE_QUESTIONS.length < 36 || SCIENCE_QUESTIONS.length > 40) {
  errors.push(`Question count must be 36-40, found ${SCIENCE_QUESTIONS.length}`);
}

const seen = new Set();
for (const q of SCIENCE_QUESTIONS) {
  if (seen.has(q.question_id)) errors.push(`Duplicate question_id ${q.question_id}`);
  seen.add(q.question_id);
  for (const field of ['question_id', 'concept_ids', 'version', 'type', 'stem', 'options', 'answer_key', 'explanation', 'difficulty']) {
    if (q[field] === undefined) errors.push(`${q.question_id} missing ${field}`);
  }
  if (q.schema_version !== SCHEMA_VERSION) errors.push(`${q.question_id} schema_version mismatch`);
  if (!Array.isArray(q.concept_ids) || q.concept_ids.length === 0) errors.push(`${q.question_id} needs concept_ids`);
  for (const id of q.concept_ids) {
    if (!conceptSet.has(id)) errors.push(`${q.question_id} maps to unknown concept ${id}`);
  }
  const optionIds = new Set(q.options.map((o) => o.id));
  if (!optionIds.has(q.answer_key)) errors.push(`${q.question_id} answer_key does not match an option`);
  const correct = q.options.find((o) => o.id === q.answer_key);
  if (!correct) errors.push(`${q.question_id} missing correct option`);
  const explanation = q.explanation.toLowerCase();
  const keyWord = (correct?.text || '').toLowerCase().split(/\W+/).filter((w) => w.length > 4)[0];
  if (keyWord && !explanation.includes(keyWord) && !explanation.includes(q.answer_key)) {
    // Explanation must still teach the keyed fact; require overlap with at least one content word from the correct option or stem.
    const stemWords = q.stem.toLowerCase().split(/\W+/).filter((w) => w.length > 5);
    const overlap = stemWords.some((w) => explanation.includes(w))
      || q.options.some((o) => o.id === q.answer_key && explanation.includes(o.text.toLowerCase().slice(0, 12)));
    if (!overlap) errors.push(`${q.question_id} explanation does not align with the answer key`);
  }
}

if (!storyCoverageOk()) errors.push('Not every concept_id has a story-skeleton slot');
for (const id of CONCEPT_IDS) {
  if (!SPECIMEN_CARDS.find((c) => c.concept_id === id)) errors.push(`Missing specimen card for ${id}`);
  const mastery = createMasteryRecord(id);
  for (const field of ['concept_id', 'state', 'evidence_count', 'distinct_variants', 'last_independent_success', 'next_due', 'delayed_successes', 'algorithm_version']) {
    if (!(field in mastery)) errors.push(`Mastery record missing ${field}`);
  }
}

const childText = childFacingText();
for (const term of BANNED_CHILD_FACING_TERMS) {
  if (childText.includes(term)) errors.push(`Banned child-facing term found: ${term}`);
}

const pages = new Set(STORY_SKELETONS.map((s) => s.page));
if (![2, 3, 4, 5, 6, 7, 8, 9, 10].every((p) => pages.has(p))) {
  errors.push('Story skeletons must cover chapter-book pages 2-10');
}

if (errors.length) {
  console.error('Science Cup validation failed:');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Science Cup validation passed: ${SCIENCE_QUESTIONS.length} questions, ${CONCEPTS.length} concepts, ${STORY_SKELETONS.length} story slots.`);
