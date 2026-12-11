// Numeric column that may come back from pg as a string, keeping null
export const toNumber = (value: string | number | null) =>
  value === null ? null : Number(value);

// Rounds to one decimal place
export const round1 = (value: number) => Math.round(value * 10) / 10;
