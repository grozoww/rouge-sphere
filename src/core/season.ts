/** Meteorological winter by the clock of the player: 1 December to the last day of February, every year. */
export const isWinter = (date: Date) => date.getMonth() === 11 || date.getMonth() < 2;
