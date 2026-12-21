import { CONCEPTS } from './concepts.js';
import { CONTENT_AUTHORED_AT, SCHEMA_VERSION } from './schema.js';

const FACTS = {
  'sci.8_10.cells.organelles':
    'The nucleus stores a cell\'s instructions, and the membrane controls what enters and leaves.',
  'sci.8_10.cells.plant_vs_animal':
    'Plant cells have a cell wall and chloroplasts; animal cells have neither.',
  'sci.8_10.weather.fronts':
    'A cold front often brings a quick change, while a warm front usually arrives more slowly.',
  'sci.8_10.weather.pressure_clouds':
    'High pressure often means fair weather; low pressure often means rising air and clouds.',
  'sci.8_10.weather.wind_precipitation':
    'Wind is moving air, and precipitation is rain, snow, sleet, or hail falling from clouds.',
  'sci.8_10.simple_machines.lever':
    'A lever is a bar that turns on a fulcrum, like a seesaw or a pair of scissors.',
  'sci.8_10.simple_machines.pulley':
    'A pulley is a grooved wheel and rope that can change the direction of a pull.',
  'sci.8_10.simple_machines.inclined_plane':
    'A ramp is an inclined plane that raises a load with less force over a longer path.',
  'sci.8_10.simple_machines.wheel_axle':
    'A wheel and axle, such as a doorknob, turns one part when the other part turns.',
  'sci.8_10.simple_machines.wedge_screw':
    'A wedge splits or holds, and a screw is an inclined plane wrapped around a cylinder.',
  'sci.8_10.water_cycle.stages':
    'Water evaporates, condenses into clouds, falls as precipitation, and collects again.',
};

const TITLES = {
  'sci.8_10.cells.organelles': 'Nucleus Keeper',
  'sci.8_10.cells.plant_vs_animal': 'Twin Cell Sketches',
  'sci.8_10.weather.fronts': 'Front Line Watch',
  'sci.8_10.weather.pressure_clouds': 'Pressure Map',
  'sci.8_10.weather.wind_precipitation': 'Rain Gauge',
  'sci.8_10.simple_machines.lever': 'Fulcrum Finder',
  'sci.8_10.simple_machines.pulley': 'Flagpole Wheel',
  'sci.8_10.simple_machines.inclined_plane': 'Ramp Runner',
  'sci.8_10.simple_machines.wheel_axle': 'Doorknob Axle',
  'sci.8_10.simple_machines.wedge_screw': 'Wedge and Thread',
  'sci.8_10.water_cycle.stages': 'Water Cycle Badge',
};

const EMBLEMS = {
  'sci.8_10.cells.organelles': 'nucleus',
  'sci.8_10.cells.plant_vs_animal': 'leaf-cell',
  'sci.8_10.weather.fronts': 'fronts',
  'sci.8_10.weather.pressure_clouds': 'clouds',
  'sci.8_10.weather.wind_precipitation': 'rain',
  'sci.8_10.simple_machines.lever': 'lever',
  'sci.8_10.simple_machines.pulley': 'pulley',
  'sci.8_10.simple_machines.inclined_plane': 'ramp',
  'sci.8_10.simple_machines.wheel_axle': 'wheel',
  'sci.8_10.simple_machines.wedge_screw': 'wedge',
  'sci.8_10.water_cycle.stages': 'cycle',
};

export const SPECIMEN_CARDS = CONCEPTS.map((concept) => ({
  schema_version: SCHEMA_VERSION,
  card_id: `specimen.${concept.concept_id}`,
  concept_id: concept.concept_id,
  title: TITLES[concept.concept_id],
  unit: concept.unit,
  fact: FACTS[concept.concept_id],
  emblem: EMBLEMS[concept.concept_id],
  updated_at: CONTENT_AUTHORED_AT,
}));

export const SPECIMEN_BY_CONCEPT = Object.fromEntries(
  SPECIMEN_CARDS.map((card) => [card.concept_id, card])
);
