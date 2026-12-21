// Test-only source fixture, never imported into the production app.
export const SOURCE = Object.freeze({
  id: 'foundation',
  audience: 'urn:ghc:iam:foundation',
  action: 'foundation:learn',
  origin: 'https://foundation.ghc.test',
  path: '/my-learning/',
  mount: 'src/content/docs/my-learning/index.mdx',
});
