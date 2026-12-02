import * as Sentry from '@sentry/vue'
import { inBrowser, type Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    const dsn = import.meta.env.VITE_SENTRY_DSN

    if (inBrowser && import.meta.env.PROD && dsn) {
      Sentry.init({
        app,
        dsn,
        integrations: [Sentry.browserTracingIntegration()],
        tracesSampleRate: 1.0,
        tracePropagationTargets: [],
      })
    }
  },
} satisfies Theme
