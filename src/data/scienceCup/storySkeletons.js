import { CONCEPT_IDS, CONTENT_AUTHORED_AT, SCHEMA_VERSION } from './schema.js';

export const STORY_SKELETONS = [
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.cells.organelles',
    page: 2,
    title: 'The Tiny Control Room',
    illustration: 'cell',
    scene:
      'On a quiet morning, a young scientist looks through a classroom microscope at a thin onion-skin slide. Inside each tiny room of the plant, a round nucleus sits like a control desk. A thin membrane wraps the room, and jelly-like cytoplasm holds the parts in place. The scientist writes, "Every living plant and animal is built from cells."',
    callout: 'The nucleus holds the cell\'s instructions. The membrane is the gatekeeper. Mitochondria release energy the cell can use.',
    check: {
      prompt: 'Which cell part holds the instructions?',
      answer: 'The nucleus',
    },
    updated_at: CONTENT_AUTHORED_AT,
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.cells.plant_vs_animal',
    page: 3,
    title: 'Two Kinds of Living Rooms',
    illustration: 'plant-animal',
    scene:
      'The scientist sketches two cells side by side. The plant cell has a stiff outer wall, green chloroplasts, and one large water vacuole. The animal cell has a membrane, a nucleus, and mitochondria, but no wall and no chloroplasts. "Plants can make food from sunlight," the scientist says. "Animals must eat food instead."',
    callout: 'Cell wall + chloroplasts + large vacuole = plant cell. No wall and no chloroplasts = animal cell.',
    check: {
      prompt: 'Which structures are found in plant cells but not animal cells?',
      answer: 'A cell wall and chloroplasts',
    },
    updated_at: CONTENT_AUTHORED_AT,
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.weather.fronts',
    page: 4,
    title: 'When Two Air Masses Meet',
    illustration: 'fronts',
    scene:
      'After lunch the sky darkens quickly. A cold front is arriving: colder air pushes under warmer air and shoves it upward. Wind gusts, clouds pile up, and a short storm rattles the windows. Later in the week a warm front arrives more slowly, with gray layers of cloud and a longer rain, then milder air.',
    callout: 'Cold front: colder air wedges under warmer air. Warm front: warmer air rises gently over colder air.',
    check: {
      prompt: 'What is a weather front?',
      answer: 'The boundary where two different air masses meet',
    },
    updated_at: CONTENT_AUTHORED_AT,
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.weather.pressure_clouds',
    page: 5,
    title: 'High Pressure, Low Pressure',
    illustration: 'clouds',
    scene:
      'The next day a weather map shows a big H over the town. Air is sinking, the sky is mostly clear, and recess is sunny. Farther west, an L marks low pressure. Air there is rising and cooling, so clouds grow. High cirrus streaks look like feathers. Puffy cumulus clouds drift by. A flat stratus layer covers the afternoon sky.',
    callout: 'High pressure: sinking air, often fair weather. Low pressure: rising air, often clouds. Cirrus = wispy, cumulus = puffy, stratus = layered.',
    check: {
      prompt: 'Which cloud type is high, thin, and wispy?',
      answer: 'Cirrus',
    },
    updated_at: CONTENT_AUTHORED_AT,
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.weather.wind_precipitation',
    page: 6,
    title: 'Moving Air and Falling Water',
    illustration: 'rain',
    scene:
      'A flag snaps on the pole. Wind is simply air moving from higher pressure toward lower pressure. Then precipitation begins: first rain, then, on a colder day, snowflakes, ice-pellet sleet, or hail from a strong storm. The scientist measures the rain in a clear cup and records the wind direction.',
    callout: 'Wind is moving air. Precipitation is water falling from clouds as rain, snow, sleet, or hail.',
    check: {
      prompt: 'What is wind?',
      answer: 'Air moving from higher pressure toward lower pressure',
    },
    updated_at: CONTENT_AUTHORED_AT,
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.simple_machines.lever',
    page: 7,
    title: 'The Seesaw Fulcrum',
    illustration: 'lever',
    scene:
      'At the park, two children sit on a seesaw. The board is a lever, and the middle support is the fulcrum. A bottle opener and a pair of scissors are levers too. When the load is closer to the fulcrum and the effort is farther away, a smaller push can lift a heavier load.',
    callout: 'A lever is a bar that turns on a fulcrum. Seesaws, scissors, and bottle openers are levers.',
    check: {
      prompt: 'What two main parts does a lever need?',
      answer: 'A bar and a fulcrum',
    },
    updated_at: CONTENT_AUTHORED_AT,
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.simple_machines.pulley',
    page: 7,
    title: 'Pull Down to Lift Up',
    illustration: 'pulley',
    scene:
      'Near the school flagpole, a grooved wheel holds a rope. That wheel is a pulley. Pulling down on the rope raises the flag. In a warehouse drawing, several pulleys share the load of a crate, so each pull needs less force even though more rope must be pulled.',
    callout: 'A single fixed pulley mainly changes the direction of the force. More pulleys can reduce the force needed to lift.',
    check: {
      prompt: 'What is a pulley?',
      answer: 'A wheel with a groove that holds a rope',
    },
    updated_at: CONTENT_AUTHORED_AT,
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.simple_machines.inclined_plane',
    page: 8,
    title: 'The Long, Kind Ramp',
    illustration: 'ramp',
    scene:
      'A heavy box waits beside a stair. Lifting it straight up is hard. Rolling it up a ramp takes less force, though the path is longer. The ramp is an inclined plane. Wheelchair ramps, playground slides, and loading ramps all use this simple machine.',
    callout: 'An inclined plane is a slanted surface. It reduces force and lengthens the path.',
    check: {
      prompt: 'What is an inclined plane?',
      answer: 'A slanted surface, such as a ramp',
    },
    updated_at: CONTENT_AUTHORED_AT,
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.simple_machines.wheel_axle',
    page: 8,
    title: 'Turn One, Turn the Other',
    illustration: 'wheel',
    scene:
      'A wagon wheel turns on its axle. A doorknob is a wheel and axle too: the round knob is the wheel, and the rod inside is the axle. A steering wheel works the same way. Turning the large wheel turns the smaller axle.',
    callout: 'A wheel and axle joins a wheel to a rod so turning one part turns the other.',
    check: {
      prompt: 'Which object is a wheel and axle?',
      answer: 'A doorknob',
    },
    updated_at: CONTENT_AUTHORED_AT,
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.simple_machines.wedge_screw',
    page: 9,
    title: 'Wedges and Spiral Screws',
    illustration: 'wedge',
    scene:
      'In the workshop, a doorstop holds a door because it is a wedge: two inclined planes joined together. A knife blade is a wedge that cuts. Nearby, a screw goes into wood. Its thread is an inclined plane wrapped around a cylinder, so turning the screw pulls it inward and holds boards tight.',
    callout: 'A wedge splits, cuts, or holds. A screw is an inclined plane wrapped around a cylinder.',
    check: {
      prompt: 'How is a screw like an inclined plane?',
      answer: 'The thread is an inclined plane wrapped around a cylinder',
    },
    updated_at: CONTENT_AUTHORED_AT,
  },
  {
    schema_version: SCHEMA_VERSION,
    concept_id: 'sci.8_10.water_cycle.stages',
    page: 10,
    title: 'Water\'s Never-Ending Journey',
    illustration: 'cycle',
    scene:
      'Sunlight warms a lake, and liquid water evaporates into invisible vapor. High in the cooler air, the vapor condenses into tiny droplets that make a cloud. Later, precipitation falls as rain. The water collects in the lake, soaks into soil, or runs off into a stream. Then the journey can begin again. The scientist smiles: the same water is used again and again in God\'s well-ordered world.',
    callout: 'Evaporation → condensation → precipitation → collection and runoff. Then the cycle repeats.',
    check: {
      prompt: 'What is condensation?',
      answer: 'Water vapor cooling and changing back into tiny liquid droplets',
    },
    updated_at: CONTENT_AUTHORED_AT,
  },
];

export const STORY_BY_CONCEPT = Object.fromEntries(
  STORY_SKELETONS.map((slot) => [slot.concept_id, slot])
);

export function storyCoverageOk() {
  return CONCEPT_IDS.every((id) => STORY_BY_CONCEPT[id]);
}
