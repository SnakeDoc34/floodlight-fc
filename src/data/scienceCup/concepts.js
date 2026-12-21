import { CONCEPT_IDS, CONTENT_AUTHORED_AT, CONTENT_VERSION, SCHEMA_VERSION } from './schema.js';

export const CONCEPTS = [
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.cells.organelles',
    subject: 'science',
    unit: 'Cells',
    objective: 'Name the main parts of a cell and tell the job of each part.',
    prerequisites: [],
    version: CONTENT_VERSION,
    updated_at: CONTENT_AUTHORED_AT,
    parent_explanation:
      'Cells are the tiny living units that make up plants and animals. The nucleus holds the cell\'s instructions, the membrane controls what enters and leaves, cytoplasm is the jelly-like filling, and mitochondria release energy the cell can use.',
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.cells.plant_vs_animal',
    subject: 'science',
    unit: 'Cells',
    objective: 'Compare plant and animal cells, including the cell wall, chloroplasts, and large vacuole.',
    prerequisites: [],
    version: CONTENT_VERSION,
    updated_at: CONTENT_AUTHORED_AT,
    parent_explanation:
      'Plant cells have a stiff cell wall, chloroplasts that capture sunlight to make food, and usually one large vacuole. Animal cells have a membrane but no cell wall and no chloroplasts.',
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.weather.fronts',
    subject: 'science',
    unit: 'Weather',
    objective: 'Describe what happens when a cold front or a warm front moves through.',
    prerequisites: [],
    version: CONTENT_VERSION,
    updated_at: CONTENT_AUTHORED_AT,
    parent_explanation:
      'A front is the boundary where two air masses meet. A cold front often brings a quick change, gusty wind, and storms. A warm front usually brings longer, steadier clouds and rain, then warmer air.',
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.weather.pressure_clouds',
    subject: 'science',
    unit: 'Weather',
    objective: 'Connect high and low air pressure with fair weather or clouds, and name common cloud types.',
    prerequisites: [],
    version: CONTENT_VERSION,
    updated_at: CONTENT_AUTHORED_AT,
    parent_explanation:
      'High pressure usually means sinking air and fair weather. Low pressure usually means rising air, clouds, and unsettled weather. Cirrus clouds are high and wispy, cumulus clouds are puffy, and stratus clouds form flat layers.',
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.weather.wind_precipitation',
    subject: 'science',
    unit: 'Weather',
    objective: 'Explain wind as moving air and name common kinds of precipitation.',
    prerequisites: [],
    version: CONTENT_VERSION,
    updated_at: CONTENT_AUTHORED_AT,
    parent_explanation:
      'Wind is air moving from higher pressure toward lower pressure. Precipitation is water that falls from clouds as rain, snow, sleet, or hail.',
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.simple_machines.lever',
    subject: 'science',
    unit: 'Simple Machines',
    objective: 'Identify a lever, its fulcrum, and how a lever helps do work.',
    prerequisites: [],
    version: CONTENT_VERSION,
    updated_at: CONTENT_AUTHORED_AT,
    parent_explanation:
      'A lever is a bar that turns on a fulcrum. Seesaws, bottle openers, and scissors use levers to make a job easier by changing the force or the distance moved.',
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.simple_machines.pulley',
    subject: 'science',
    unit: 'Simple Machines',
    objective: 'Explain how a pulley uses a wheel and rope to lift or change the direction of a force.',
    prerequisites: [],
    version: CONTENT_VERSION,
    updated_at: CONTENT_AUTHORED_AT,
    parent_explanation:
      'A pulley is a wheel with a groove for a rope. A single fixed pulley mainly changes the direction of the pull. More pulleys can reduce the force needed to lift a load.',
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.simple_machines.inclined_plane',
    subject: 'science',
    unit: 'Simple Machines',
    objective: 'Describe an inclined plane as a ramp that reduces the force needed to raise a load.',
    prerequisites: [],
    version: CONTENT_VERSION,
    updated_at: CONTENT_AUTHORED_AT,
    parent_explanation:
      'An inclined plane is a slanted surface, like a ramp. It lets you move a heavy load upward with less force, though you travel a longer path.',
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.simple_machines.wheel_axle',
    subject: 'science',
    unit: 'Simple Machines',
    objective: 'Recognize a wheel and axle and give everyday examples.',
    prerequisites: [],
    version: CONTENT_VERSION,
    updated_at: CONTENT_AUTHORED_AT,
    parent_explanation:
      'A wheel and axle is a wheel attached to a rod. Turning one part turns the other. Steering wheels, doorknobs, and wagon wheels are examples.',
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.simple_machines.wedge_screw',
    subject: 'science',
    unit: 'Simple Machines',
    objective: 'Identify a wedge and a screw and explain the job of each.',
    prerequisites: [],
    version: CONTENT_VERSION,
    updated_at: CONTENT_AUTHORED_AT,
    parent_explanation:
      'A wedge is two inclined planes joined to split, cut, or hold things, like an axe or a doorstop. A screw is an inclined plane wrapped around a cylinder and is used to fasten or lift.',
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.water_cycle.stages',
    subject: 'science',
    unit: 'Water Cycle',
    objective: 'Sequence evaporation, condensation, precipitation, and collection or runoff in the water cycle.',
    prerequisites: [],
    version: CONTENT_VERSION,
    updated_at: CONTENT_AUTHORED_AT,
    parent_explanation:
      'The water cycle moves Earth\'s water again and again. The Sun helps water evaporate into vapor, vapor cools and condenses into clouds, precipitation falls, and water collects in oceans, lakes, soil, and streams.',
  },
];

export const CONCEPT_BY_ID = Object.fromEntries(CONCEPTS.map((c) => [c.concept_id, c]));

export function assertConceptCatalog() {
  const ids = CONCEPTS.map((c) => c.concept_id);
  if (ids.length !== 11) throw new Error('Science Cup requires 11 concepts');
  for (const id of CONCEPT_IDS) {
    if (!CONCEPT_BY_ID[id]) throw new Error(`Missing concept ${id}`);
  }
}
