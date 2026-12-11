// Reads an env var that must be set, failing startup when it is missing
export const required = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not defined`);
  }
  return value;
};
