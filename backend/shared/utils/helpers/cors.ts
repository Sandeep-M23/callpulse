import { ORIGIN_WILDCARD_PATTERN } from '../constants/cors';

// Escapes regular expression characters in a literal piece of an origin
const escapeRegex = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Turns one configured origin into a matcher; trailing slashes and case are ignored, "*" matches within one label
export const originMatcher = (configured: string) => {
  const pattern = configured.trim().replace(/\/+$/, '').toLowerCase();
  if (!pattern.includes('*')) return (origin: string) => origin === pattern;
  const regex = new RegExp(
    `^${pattern.split('*').map(escapeRegex).join(ORIGIN_WILDCARD_PATTERN)}$`
  );
  return (origin: string) => regex.test(origin);
};

// The value for the cors package's origin option: any origin when none are configured, otherwise only matching ones
export const corsOriginOption = (configured: string[]) => {
  if (!configured.length) return true;
  const matchers = configured.map(originMatcher);
  return (
    origin: string | undefined,
    callback: (error: Error | null, allow?: boolean) => void
  ) => {
    // Requests without an Origin header (curl, the simulator) are not browser cross-origin calls
    callback(
      null,
      !origin || matchers.some(matches => matches(origin.toLowerCase()))
    );
  };
};
