import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalog } from '../src/catalog.ts';
import { classifyImage, designFor, validRegion } from '../src/catalog-policy.ts';

const get = (id) => catalog.find((app) => app.id === id);
const reduced = { element: 'Floating toolbar', x: 0.06, y: 0.82, width: 0.88, height: 0.1 };

test('catalog keeps unresolved source media out of verified screens and walkthroughs', () => {
  const screens = new Set();
  for (const app of catalog) {
    assert(app.screens.every((image) => image.imageKind === 'screen'));
    assert(app.gallery.every((image) => ['promo', 'unreviewed'].includes(image.imageKind)));
    for (const image of [...app.screens, ...app.gallery]) {
      assert(!screens.has(image.id), image.id);
      screens.add(image.id);
      assert(image.regions?.every(validRegion) ?? true);
    }
    for (const flow of app.flows) assert(flow.steps.every((step) => app.screens.some(({ id }) => id === step.screenId)));
    if (app.design === 'Material 3 Expressive') assert.equal(new URL(app.designSource).protocol, 'https:');
  }
  assert.equal(classifyImage({ source: 'https://play.google.com/store/apps/details?id=example' }), 'promo');
  assert.equal(classifyImage({ source: 'https://example.org/screens.png' }), 'unreviewed');
  assert.equal(classifyImage({ source: '' }), 'unreviewed');
  assert.equal(get('blockit').screens.length, 0);
  assert(get('blockit').gallery.every(({ imageKind }) => imageKind === 'promo'));
  assert(get('blockit').gallery.length);
  assert(get('boxlore').screens.every(({ origin }) => origin === 'publisher-render'));
  assert(get('boxlore').screens.length >= 6);
  assert(get('algidy').screens.length >= 2);
  assert(get('algidy').screens.every(({ capture }) => capture?.version));
  assert(get('airsync').screens.length >= 5 && get('airsync').screens.every(({ capture }) => capture?.device));
  assert(get('1money').screens.every(({ source }) => new URL(source).hostname !== 'play.google.com'));
  assert(get('ilay-for-reddit').screens.every(({ frame }) => frame === 'rounded-device'));
});

test('reviewed Material You and Material 3 references include independent sources, crops, and flows', () => {
  const sources = new Set();
  for (const id of ['material-files', 'kde-connect', 'tasky', 'searxist', 'batt', 'filester', 'mint-calculator']) {
    const app = get(id);
    assert(app.screens.length > 0, id);
    for (const screen of app.screens) {
      assert.equal(screen.origin, 'publisher-screenshot');
      assert(!app.gallery.some(({ id }) => id === screen.id));
      assert(new URL(screen.publisherImage).hostname);
      sources.add(new URL(screen.source).hostname);
    }
    assert(app.screens.some(({ regions }) => regions?.length), id);
  }
  assert(sources.size >= 5);
  assert(get('material-files').screens.some(({ regions }) => regions?.some(({ element }) => element === 'Navigation drawer')));
  assert(get('kde-connect').flows.length > 0);
  assert(get('kde-connect').screens.some(({ regions }) => regions?.some(({ element }) => element === 'Navigation drawer')));
  assert(get('filester').flows.length > 0);
  assert(get('antennapod').screens.length === 0 && get('antennapod').gallery.every(({ imageKind }) => imageKind === 'promo'));
  assert(catalog.filter((app) => app.screens.length && app.design === 'Material You').length >= 12);
  assert(catalog.filter((app) => app.screens.length && app.design === 'Material 3').length >= 8);
});

test('Expressive and Material You are distinct, and crops isolate part of the screen', () => {
  assert.equal(designFor('MD3E', false), 'Expressive candidate');
  assert.equal(designFor('MD3E', true), 'Material 3 Expressive');
  assert.equal(designFor('MDY', false), 'Material You');
  assert.equal(designFor('MY', false), 'Material You');
  assert.equal(designFor('MD', false), 'Material 3');
  assert(validRegion(reduced));
  assert(!validRegion({ ...reduced, height: 0.2 }));
  assert(!validRegion({ ...reduced, x: 0, y: 0, width: 1, height: 1 }));
});
