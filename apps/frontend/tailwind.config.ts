import type { Config } from 'tailwindcss';

/**
 * Design tokens transcribed from the mockups in docs/mockups/. Every mockup
 * ships the same Material-3 style token set, so these names (primary,
 * on-surface, surface-container-high, …) are used verbatim in the markup to keep
 * the implementation checkable against the reference HTML.
 */
const config: Config = {
  theme: {
    extend: {
      colors: {
        'background': '#f7fafc',
        'error': '#ba1a1a',
        'error-container': '#ffdad6',
        'inverse-on-surface': '#eef1f3',
        'inverse-primary': '#ffb59d',
        'inverse-surface': '#2d3133',
        'on-background': '#181c1e',
        'on-error': '#ffffff',
        'on-error-container': '#93000a',
        'on-primary': '#ffffff',
        'on-primary-container': '#5f1900',
        'on-primary-fixed': '#390c00',
        'on-primary-fixed-variant': '#832600',
        'on-secondary': '#ffffff',
        'on-secondary-container': '#5e6473',
        'on-secondary-fixed': '#161c27',
        'on-secondary-fixed-variant': '#414754',
        'on-surface': '#181c1e',
        'on-surface-variant': '#594139',
        'on-tertiary': '#ffffff',
        'on-tertiary-container': '#283243',
        'on-tertiary-fixed': '#121c2c',
        'on-tertiary-fixed-variant': '#3d4759',
        'outline': '#8d7168',
        'outline-variant': '#e1bfb5',
        'primary': '#ab3500',
        'primary-container': '#ff6b35',
        'primary-fixed': '#ffdbd0',
        'primary-fixed-dim': '#ffb59d',
        'secondary': '#585e6c',
        'secondary-container': '#dde2f3',
        'secondary-fixed': '#dde2f3',
        'secondary-fixed-dim': '#c1c6d7',
        'surface': '#f7fafc',
        'surface-bright': '#f7fafc',
        'surface-container': '#ebeef0',
        'surface-container-high': '#e5e9eb',
        'surface-container-highest': '#e0e3e5',
        'surface-container-low': '#f1f4f6',
        'surface-container-lowest': '#ffffff',
        'surface-dim': '#d7dadc',
        'surface-tint': '#ab3500',
        'surface-variant': '#e0e3e5',
        'tertiary': '#555f71',
        'tertiary-container': '#909aae',
        'tertiary-fixed': '#d9e3f9',
        'tertiary-fixed-dim': '#bdc7dc',
        // Retained from the previous palette so existing utilities keep working.
        accent: '#ff6b35',
        deepNavy: '#1A202C',
      },
      fontSize: {
        'display-lg': ['48px', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '800' }],
        'label-sm': ['12px', { lineHeight: '1', fontWeight: '500' }],
        'headline-md': ['30px', { lineHeight: '1.3', letterSpacing: '-0.01em', fontWeight: '700' }],
        'body-lg': ['18px', { lineHeight: '1.6', fontWeight: '400' }],
        'display-lg-mobile': ['36px', { lineHeight: '1.2', letterSpacing: '-0.02em', fontWeight: '800' }],
        'label-bold': ['14px', { lineHeight: '1', letterSpacing: '0.05em', fontWeight: '700' }],
        'body-md': ['16px', { lineHeight: '1.6', fontWeight: '400' }],
        'headline-sm': ['24px', { lineHeight: '1.4', fontWeight: '600' }],
      },
      spacing: {
        'margin-mobile': '20px',
        'gutter': '24px',
        'margin-desktop': '64px',
        'unit': '8px',
        'container-max': '1280px',
      },
      maxWidth: {
        'container-max': '1280px',
      },
      borderRadius: {
        'DEFAULT': '0.25rem',
        'lg': '0.5rem',
        'xl': '0.75rem',
        'full': '9999px',
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
    },
  },
};

export default config;
