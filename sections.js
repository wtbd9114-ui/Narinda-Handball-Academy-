export const SECTIONS = [
  ["matches", "Matches & Upcoming Tournaments", false],
  ["compare", "Player Comparison", false],
  ["blood", "Blood Bank", true],
  ["training", "Training Schedule", false],
  ["gallery", "Photo / Video Gallery", false],
  ["joinform", "Join Request Form", false]
];
export const isOn = (c, k, d) => (c?.["show_" + k] === undefined ? d : c["show_" + k] === true);
