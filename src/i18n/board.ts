// Owned by Task 3. Add keys to both objects; read them as t('board.<key>').
const de = {
  cell: '{terrain}, {number}, Reihe {line}',
  cellPlain: '{terrain}, Reihe {line}',
  summary: 'Karte mit {islands} Inseln, {harbours} Häfen',
  summaryOne: 'Karte mit 1 Insel, {harbours} Häfen',
};

const en: Record<keyof typeof de, string> = {
  cell: '{terrain}, {number}, line {line}',
  cellPlain: '{terrain}, line {line}',
  summary: 'Map with {islands} islands, {harbours} harbours',
  summaryOne: 'Map with 1 island, {harbours} harbours',
};

export const board = { de, en };
