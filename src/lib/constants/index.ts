export const DEFAULT_Z_INDEX: Record<string, number> = {
  area: 5, // lowest layer, background
  zone: 10, // operational zone
  pipe: 15,
  "water-pump": 20,
  sprinkler: 20,
  meter: 20,
  "isolation-valve": 25,
  "control-valve": 25,
  motor: 30,
  "level-transmitter": 30,
  "soil-moisture-sensor": 30,
  rect: 35,
  circle: 35,
  ellipse: 35,
  capsule: 35,
  cylinder: 35,
  tee: 40,
  cross: 40,
  text: 50, // always on top
  custom: 45,
  label: 50,
};
