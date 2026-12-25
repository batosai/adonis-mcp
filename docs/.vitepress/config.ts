import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv, type DefaultTheme, type UserConfigFn } from 'vitepress'
import { buildAgentMarkdown } from './agent_markdown.js'

// https://vitepress.dev/reference/site-config
const config = defineConfig({
  title: "Adonis MCP",
  description: "Model Context Protocol for AdonisJS",
  head: [
    [
      'script',
      {
        'defer': '',
        'src': 'https://umami.jrmc.dev/script.js',
        'data-website-id': 'f972c66b-7885-43fb-a20e-9c77fc1d6347',
      },
    ],
  ],
  sitemap: {
    hostname: 'https://adonis-mcp.jrmc.dev',
  },
  buildEnd: buildAgentMarkdown,
  themeConfig: {
    search: { provider: 'local' },
    // https://vitepress.dev/reference/default-theme-config
    // nav: [
    //   { text: 'Home', link: '/' },
    //   { text: 'Examples', link: '/markdown-examples' }
    // ],

    sidebar: [
      {
        text: 'Introduction',
        link: '/introduction'
      },
      {
        text: 'Installation',
        link: '/installation'
      },
      {
        text: 'Tools',
        link: '/tools'
      },
      {
        text: 'Resources',
        link: '/resources'
      },
      {
        text: 'Prompts',
        link: '/prompts'
      },
      {
        text: 'Responses',
        link: '/responses'
      },
      {
        text: 'Validation',
        link: '/validation'
      },
      {
        text: 'Authentication & Authorization',
        link: '/authentication'
      },
      {
        text: 'Dependency Injection',
        link: '/dependency-injection'
      },
      {
        text: 'Middleware & sessions',
        link: '/sessions'
      },
      {
        text: 'MCP 2026-07-28',
        link: '/protocol'
      },
      {
        text: 'Events',
        link: '/events'
      },
      {
        text: 'Inspector',
        link: '/inspector'
      },
      {
        text: 'Unit Tests',
        link: '/unit-tests'
      },
      {
        text: 'Agent Skills',
        link: '/skills'
      },
      {
        text: 'Demos',
        link: '/demos',
      },
      {
        text: 'Starter Kit',
        link: '/starter'
      },
      {
        text: 'ChangeLog',
        link: '/changelog',
      },
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/batosai/adonis-mcp' }
    ]
  }
})

const configure: UserConfigFn<DefaultTheme.Config> = ({ mode }) => {
  const envDir = fileURLToPath(new URL('../', import.meta.url))
  const { VITE_RUSTRAK_PROJECT, VITE_RUSTRAK_KEY } = loadEnv(mode, envDir)

  if (!VITE_RUSTRAK_PROJECT || !VITE_RUSTRAK_KEY) {
    return config
  }

  return {
    ...config,
    head: [
      ...(config.head ?? []),
      [
        'script',
        {
          defer: '',
          src: 'https://rustrak.jrmc.app/public/web-traffic/script.js',
          'data-project': VITE_RUSTRAK_PROJECT,
          'data-key': VITE_RUSTRAK_KEY,
        },
      ],
    ],
  }
}

export default configure
