import {
  corsOriginOption,
  originMatcher,
} from '../../shared/utils/helpers/cors';

const allowed = (configured: string[], origin?: string) =>
  new Promise<boolean | undefined>(resolve => {
    const option = corsOriginOption(configured);
    if (option === true) return resolve(true);
    (option as Exclude<typeof option, true>)(origin, (_error, allow) =>
      resolve(allow)
    );
  });

describe('originMatcher', () => {
  it('matches an exact origin only', () => {
    const matches = originMatcher('https://app.vercel.app');
    expect(matches('https://app.vercel.app')).toBe(true);
    expect(matches('https://app.vercel.app.evil.com')).toBe(false);
    expect(matches('http://app.vercel.app')).toBe(false);
  });

  it('ignores a trailing slash and letter case in the configured value', () => {
    expect(
      originMatcher('HTTPS://App.Vercel.app/')('https://app.vercel.app')
    ).toBe(true);
  });

  it('lets * stand for one hostname label, including hyphens, and nothing more', () => {
    const matches = originMatcher(
      'https://callpulse-*-sandeep-ms-projects.vercel.app'
    );
    expect(
      matches('https://callpulse-gcbyp7ejo-sandeep-ms-projects.vercel.app')
    ).toBe(true);
    expect(
      matches('https://callpulse-git-main-sandeep-ms-projects.vercel.app')
    ).toBe(true);
    expect(matches('https://callpulse-x-other-team.vercel.app')).toBe(false);
    expect(
      matches('https://callpulse-a.evil.com-sandeep-ms-projects.vercel.app')
    ).toBe(false);
    expect(matches('https://callpulse--sandeep-ms-projects.vercel.app')).toBe(
      false
    );
  });

  it('matches a localhost port with a wildcard', () => {
    const matches = originMatcher('http://localhost:*');
    expect(matches('http://localhost:3000')).toBe(true);
    expect(matches('http://localhost:3001')).toBe(true);
    expect(matches('http://localhost.evil.com:3000')).toBe(false);
  });
});

describe('corsOriginOption', () => {
  it('allows any origin when none are configured', () => {
    expect(corsOriginOption([])).toBe(true);
  });

  it('allows configured origins and requests with no Origin header, and blocks the rest', async () => {
    const configured = ['https://a.vercel.app', 'https://b-*.vercel.app'];
    expect(await allowed(configured, 'https://a.vercel.app')).toBe(true);
    expect(await allowed(configured, 'https://b-123.vercel.app')).toBe(true);
    expect(await allowed(configured, undefined)).toBe(true);
    expect(await allowed(configured, 'https://evil.example.com')).toBe(false);
  });
});
