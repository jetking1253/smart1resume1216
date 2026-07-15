export const APP_ROUTES = Object.freeze({
  resume: '/resume',
  import: '/import',
  jdAnalysis: '/jd-analysis',
  optimization: '/resume-optimization',
  interview: '/interview-prep',
} as const);

export type AppRoute = (typeof APP_ROUTES)[keyof typeof APP_ROUTES];
