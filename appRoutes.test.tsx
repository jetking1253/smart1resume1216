import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { APP_ROUTES } from './appRoutes';

const createMemoryStorage = (): Storage => {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => Array.from(values.keys())[index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => values.set(key, value),
  };
};

describe('SmartResume application routes', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    vi.stubGlobal('window', {
      matchMedia: () => ({ matches: false }),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    [APP_ROUTES.resume, 'resume-workspace'],
    [APP_ROUTES.import, 'smart-import'],
    [APP_ROUTES.jdAnalysis, 'jd-analysis'],
    [APP_ROUTES.optimization, 'resume-optimization'],
    [APP_ROUTES.interview, 'interview-prep'],
  ])('renders %s as an independent page', (path, pageName) => {
    const html = renderToStaticMarkup(
      <MemoryRouter
        initialEntries={[path]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <App />
      </MemoryRouter>,
    );

    expect(html).toContain(`data-page="${pageName}"`);
  });

  it('keeps every workflow on a unique path', () => {
    const paths = Object.values(APP_ROUTES);
    expect(new Set(paths).size).toBe(paths.length);
  });
});
