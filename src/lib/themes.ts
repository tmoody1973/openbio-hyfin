export type ThemeSurface = {
  radius: string;
  borderWidth: string;
  borderColor: string; // CSS color or var()
  shadow: string;
};

export type ThemePreset = {
  name: string;
  label: string;
  pro: boolean;
  colors: {
    light: Record<string, string>;
    dark: Record<string, string>;
  };
  surface?: ThemeSurface;
};

/** Reproduces today's look — applied to every theme that omits `surface`. */
export const DEFAULT_SURFACE: ThemeSurface = {
  radius: '1rem',
  borderWidth: '1px',
  borderColor: 'var(--border)',
  shadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    name: 'default',
    label: 'Default',
    pro: false,
    colors: {
      light: {
        '--background': 'oklch(0.99 0.005 80)',
        '--foreground': 'oklch(0.145 0 0)',
        '--card': 'oklch(1 0 0)',
        '--card-foreground': 'oklch(0.145 0 0)',
        '--border': 'oklch(0.922 0 0)',
        '--muted': 'oklch(0.97 0 0)',
        '--muted-foreground': 'oklch(0.556 0 0)',
        '--primary': 'oklch(0.205 0 0)',
        '--primary-foreground': 'oklch(0.985 0 0)',
        '--accent': 'oklch(0.97 0 0)',
        '--accent-foreground': 'oklch(0.205 0 0)',
      },
      dark: {
        '--background': 'oklch(0.145 0 0)',
        '--foreground': 'oklch(0.985 0 0)',
        '--card': 'oklch(0.205 0 0)',
        '--card-foreground': 'oklch(0.985 0 0)',
        '--border': 'oklch(0.3 0 0)',
        '--muted': 'oklch(0.27 0 0)',
        '--muted-foreground': 'oklch(0.65 0 0)',
        '--primary': 'oklch(0.985 0 0)',
        '--primary-foreground': 'oklch(0.205 0 0)',
        '--accent': 'oklch(0.27 0 0)',
        '--accent-foreground': 'oklch(0.985 0 0)',
      },
    },
  },
  {
    name: 'slate',
    label: 'Slate',
    pro: false,
    colors: {
      light: {
        '--background': 'oklch(0.98 0.005 250)',
        '--foreground': 'oklch(0.15 0.02 260)',
        '--card': 'oklch(1 0 0)',
        '--card-foreground': 'oklch(0.15 0.02 260)',
        '--border': 'oklch(0.9 0.01 250)',
        '--muted': 'oklch(0.95 0.008 250)',
        '--muted-foreground': 'oklch(0.5 0.015 260)',
        '--primary': 'oklch(0.25 0.02 260)',
        '--primary-foreground': 'oklch(0.98 0.005 250)',
        '--accent': 'oklch(0.93 0.01 250)',
        '--accent-foreground': 'oklch(0.25 0.02 260)',
      },
      dark: {
        '--background': 'oklch(0.15 0.02 260)',
        '--foreground': 'oklch(0.95 0.005 250)',
        '--card': 'oklch(0.2 0.02 260)',
        '--card-foreground': 'oklch(0.95 0.005 250)',
        '--border': 'oklch(0.3 0.015 260)',
        '--muted': 'oklch(0.25 0.015 260)',
        '--muted-foreground': 'oklch(0.65 0.01 250)',
        '--primary': 'oklch(0.95 0.005 250)',
        '--primary-foreground': 'oklch(0.2 0.02 260)',
        '--accent': 'oklch(0.28 0.015 260)',
        '--accent-foreground': 'oklch(0.95 0.005 250)',
      },
    },
  },
  {
    name: 'stone',
    label: 'Stone',
    pro: false,
    colors: {
      light: {
        '--background': 'oklch(0.98 0.005 60)',
        '--foreground': 'oklch(0.16 0.01 50)',
        '--card': 'oklch(0.995 0.003 60)',
        '--card-foreground': 'oklch(0.16 0.01 50)',
        '--border': 'oklch(0.91 0.008 60)',
        '--muted': 'oklch(0.95 0.006 60)',
        '--muted-foreground': 'oklch(0.52 0.01 50)',
        '--primary': 'oklch(0.28 0.01 50)',
        '--primary-foreground': 'oklch(0.98 0.005 60)',
        '--accent': 'oklch(0.93 0.008 60)',
        '--accent-foreground': 'oklch(0.28 0.01 50)',
      },
      dark: {
        '--background': 'oklch(0.16 0.01 50)',
        '--foreground': 'oklch(0.95 0.005 60)',
        '--card': 'oklch(0.22 0.01 50)',
        '--card-foreground': 'oklch(0.95 0.005 60)',
        '--border': 'oklch(0.32 0.008 50)',
        '--muted': 'oklch(0.27 0.008 50)',
        '--muted-foreground': 'oklch(0.63 0.008 60)',
        '--primary': 'oklch(0.95 0.005 60)',
        '--primary-foreground': 'oklch(0.22 0.01 50)',
        '--accent': 'oklch(0.3 0.008 50)',
        '--accent-foreground': 'oklch(0.95 0.005 60)',
      },
    },
  },
  {
    name: 'midnight',
    label: 'Midnight',
    pro: true,
    colors: {
      light: {
        '--background': 'oklch(0.97 0.01 260)',
        '--foreground': 'oklch(0.2 0.04 260)',
        '--card': 'oklch(0.99 0.005 260)',
        '--card-foreground': 'oklch(0.2 0.04 260)',
        '--border': 'oklch(0.88 0.02 260)',
        '--muted': 'oklch(0.93 0.015 260)',
        '--muted-foreground': 'oklch(0.48 0.03 260)',
        '--primary': 'oklch(0.35 0.08 260)',
        '--primary-foreground': 'oklch(0.98 0.005 260)',
        '--accent': 'oklch(0.9 0.02 260)',
        '--accent-foreground': 'oklch(0.3 0.06 260)',
      },
      dark: {
        '--background': 'oklch(0.14 0.04 260)',
        '--foreground': 'oklch(0.93 0.01 260)',
        '--card': 'oklch(0.19 0.04 260)',
        '--card-foreground': 'oklch(0.93 0.01 260)',
        '--border': 'oklch(0.28 0.04 260)',
        '--muted': 'oklch(0.24 0.04 260)',
        '--muted-foreground': 'oklch(0.62 0.02 260)',
        '--primary': 'oklch(0.65 0.1 260)',
        '--primary-foreground': 'oklch(0.14 0.04 260)',
        '--accent': 'oklch(0.26 0.04 260)',
        '--accent-foreground': 'oklch(0.93 0.01 260)',
      },
    },
  },
  {
    name: 'ocean',
    label: 'Ocean',
    pro: true,
    colors: {
      light: {
        '--background': 'oklch(0.97 0.01 195)',
        '--foreground': 'oklch(0.18 0.04 200)',
        '--card': 'oklch(0.99 0.005 195)',
        '--card-foreground': 'oklch(0.18 0.04 200)',
        '--border': 'oklch(0.88 0.025 195)',
        '--muted': 'oklch(0.93 0.02 195)',
        '--muted-foreground': 'oklch(0.48 0.03 200)',
        '--primary': 'oklch(0.45 0.1 195)',
        '--primary-foreground': 'oklch(0.98 0.005 195)',
        '--accent': 'oklch(0.9 0.025 195)',
        '--accent-foreground': 'oklch(0.35 0.08 200)',
      },
      dark: {
        '--background': 'oklch(0.15 0.04 200)',
        '--foreground': 'oklch(0.93 0.01 195)',
        '--card': 'oklch(0.2 0.04 200)',
        '--card-foreground': 'oklch(0.93 0.01 195)',
        '--border': 'oklch(0.3 0.04 200)',
        '--muted': 'oklch(0.25 0.04 200)',
        '--muted-foreground': 'oklch(0.62 0.02 195)',
        '--primary': 'oklch(0.7 0.12 195)',
        '--primary-foreground': 'oklch(0.15 0.04 200)',
        '--accent': 'oklch(0.28 0.04 200)',
        '--accent-foreground': 'oklch(0.93 0.01 195)',
      },
    },
  },
  {
    name: 'sunset',
    label: 'Sunset',
    pro: true,
    colors: {
      light: {
        '--background': 'oklch(0.98 0.01 70)',
        '--foreground': 'oklch(0.2 0.03 50)',
        '--card': 'oklch(0.99 0.005 70)',
        '--card-foreground': 'oklch(0.2 0.03 50)',
        '--border': 'oklch(0.9 0.025 65)',
        '--muted': 'oklch(0.94 0.02 70)',
        '--muted-foreground': 'oklch(0.5 0.03 50)',
        '--primary': 'oklch(0.6 0.15 50)',
        '--primary-foreground': 'oklch(0.98 0.005 70)',
        '--accent': 'oklch(0.92 0.03 65)',
        '--accent-foreground': 'oklch(0.4 0.1 50)',
      },
      dark: {
        '--background': 'oklch(0.16 0.02 50)',
        '--foreground': 'oklch(0.94 0.01 70)',
        '--card': 'oklch(0.21 0.03 50)',
        '--card-foreground': 'oklch(0.94 0.01 70)',
        '--border': 'oklch(0.3 0.03 50)',
        '--muted': 'oklch(0.26 0.03 50)',
        '--muted-foreground': 'oklch(0.63 0.02 70)',
        '--primary': 'oklch(0.72 0.15 50)',
        '--primary-foreground': 'oklch(0.16 0.02 50)',
        '--accent': 'oklch(0.28 0.03 50)',
        '--accent-foreground': 'oklch(0.94 0.01 70)',
      },
    },
  },
  {
    name: 'forest',
    label: 'Forest',
    pro: true,
    colors: {
      light: {
        '--background': 'oklch(0.97 0.01 145)',
        '--foreground': 'oklch(0.18 0.04 150)',
        '--card': 'oklch(0.99 0.005 145)',
        '--card-foreground': 'oklch(0.18 0.04 150)',
        '--border': 'oklch(0.88 0.025 145)',
        '--muted': 'oklch(0.93 0.02 145)',
        '--muted-foreground': 'oklch(0.48 0.03 150)',
        '--primary': 'oklch(0.45 0.1 150)',
        '--primary-foreground': 'oklch(0.98 0.005 145)',
        '--accent': 'oklch(0.9 0.025 145)',
        '--accent-foreground': 'oklch(0.35 0.08 150)',
      },
      dark: {
        '--background': 'oklch(0.15 0.03 150)',
        '--foreground': 'oklch(0.93 0.01 145)',
        '--card': 'oklch(0.2 0.03 150)',
        '--card-foreground': 'oklch(0.93 0.01 145)',
        '--border': 'oklch(0.3 0.03 150)',
        '--muted': 'oklch(0.25 0.03 150)',
        '--muted-foreground': 'oklch(0.62 0.02 145)',
        '--primary': 'oklch(0.65 0.12 150)',
        '--primary-foreground': 'oklch(0.15 0.03 150)',
        '--accent': 'oklch(0.28 0.03 150)',
        '--accent-foreground': 'oklch(0.93 0.01 145)',
      },
    },
  },
  {
    name: 'rose',
    label: 'Rose',
    pro: true,
    colors: {
      light: {
        '--background': 'oklch(0.98 0.01 350)',
        '--foreground': 'oklch(0.2 0.03 345)',
        '--card': 'oklch(0.99 0.005 350)',
        '--card-foreground': 'oklch(0.2 0.03 345)',
        '--border': 'oklch(0.9 0.02 350)',
        '--muted': 'oklch(0.94 0.015 350)',
        '--muted-foreground': 'oklch(0.5 0.025 345)',
        '--primary': 'oklch(0.55 0.15 350)',
        '--primary-foreground': 'oklch(0.98 0.005 350)',
        '--accent': 'oklch(0.92 0.02 350)',
        '--accent-foreground': 'oklch(0.4 0.1 345)',
      },
      dark: {
        '--background': 'oklch(0.16 0.025 345)',
        '--foreground': 'oklch(0.94 0.01 350)',
        '--card': 'oklch(0.21 0.03 345)',
        '--card-foreground': 'oklch(0.94 0.01 350)',
        '--border': 'oklch(0.3 0.03 345)',
        '--muted': 'oklch(0.26 0.03 345)',
        '--muted-foreground': 'oklch(0.63 0.015 350)',
        '--primary': 'oklch(0.7 0.15 350)',
        '--primary-foreground': 'oklch(0.16 0.025 345)',
        '--accent': 'oklch(0.28 0.03 345)',
        '--accent-foreground': 'oklch(0.94 0.01 350)',
      },
    },
  },
  {
    name: 'lavender',
    label: 'Lavender',
    pro: true,
    colors: {
      light: {
        '--background': 'oklch(0.97 0.015 300)',
        '--foreground': 'oklch(0.2 0.04 295)',
        '--card': 'oklch(0.99 0.008 300)',
        '--card-foreground': 'oklch(0.2 0.04 295)',
        '--border': 'oklch(0.89 0.025 300)',
        '--muted': 'oklch(0.93 0.02 300)',
        '--muted-foreground': 'oklch(0.5 0.03 295)',
        '--primary': 'oklch(0.5 0.13 295)',
        '--primary-foreground': 'oklch(0.98 0.005 300)',
        '--accent': 'oklch(0.91 0.025 300)',
        '--accent-foreground': 'oklch(0.38 0.1 295)',
      },
      dark: {
        '--background': 'oklch(0.15 0.03 295)',
        '--foreground': 'oklch(0.93 0.01 300)',
        '--card': 'oklch(0.2 0.035 295)',
        '--card-foreground': 'oklch(0.93 0.01 300)',
        '--border': 'oklch(0.3 0.035 295)',
        '--muted': 'oklch(0.25 0.035 295)',
        '--muted-foreground': 'oklch(0.62 0.02 300)',
        '--primary': 'oklch(0.68 0.13 295)',
        '--primary-foreground': 'oklch(0.15 0.03 295)',
        '--accent': 'oklch(0.28 0.035 295)',
        '--accent-foreground': 'oklch(0.93 0.01 300)',
      },
    },
  },
  {
    name: 'noir',
    label: 'Noir',
    pro: true,
    colors: {
      light: {
        '--background': 'oklch(1 0 0)',
        '--foreground': 'oklch(0 0 0)',
        '--card': 'oklch(0.97 0 0)',
        '--card-foreground': 'oklch(0 0 0)',
        '--border': 'oklch(0.85 0 0)',
        '--muted': 'oklch(0.93 0 0)',
        '--muted-foreground': 'oklch(0.4 0 0)',
        '--primary': 'oklch(0 0 0)',
        '--primary-foreground': 'oklch(1 0 0)',
        '--accent': 'oklch(0.93 0 0)',
        '--accent-foreground': 'oklch(0 0 0)',
      },
      dark: {
        '--background': 'oklch(0 0 0)',
        '--foreground': 'oklch(1 0 0)',
        '--card': 'oklch(0.1 0 0)',
        '--card-foreground': 'oklch(1 0 0)',
        '--border': 'oklch(0.2 0 0)',
        '--muted': 'oklch(0.15 0 0)',
        '--muted-foreground': 'oklch(0.65 0 0)',
        '--primary': 'oklch(1 0 0)',
        '--primary-foreground': 'oklch(0 0 0)',
        '--accent': 'oklch(0.15 0 0)',
        '--accent-foreground': 'oklch(1 0 0)',
      },
    },
  },
  {
    name: 'retro',
    label: 'Retro',
    pro: false,
    colors: {
      light: {
        '--background': 'oklch(0.96 0.03 95)',
        '--foreground': 'oklch(0.15 0 0)',
        '--card': 'oklch(0.92 0.12 95)',
        '--card-foreground': 'oklch(0.15 0 0)',
        '--border': 'oklch(0.15 0 0)',
        '--muted': 'oklch(0.88 0.04 95)',
        '--muted-foreground': 'oklch(0.3 0 0)',
        '--primary': 'oklch(0.15 0 0)',
        '--primary-foreground': 'oklch(0.97 0.05 95)',
        '--accent': 'oklch(0.72 0.18 25)',
        '--accent-foreground': 'oklch(0.15 0 0)',
      },
      dark: {
        '--background': 'oklch(0.18 0.02 95)',
        '--foreground': 'oklch(0.97 0.02 95)',
        '--card': 'oklch(0.28 0.08 95)',
        '--card-foreground': 'oklch(0.97 0.02 95)',
        '--border': 'oklch(0.97 0.02 95)',
        '--muted': 'oklch(0.24 0.03 95)',
        '--muted-foreground': 'oklch(0.75 0.02 95)',
        '--primary': 'oklch(0.97 0.02 95)',
        '--primary-foreground': 'oklch(0.18 0.02 95)',
        '--accent': 'oklch(0.72 0.18 25)',
        '--accent-foreground': 'oklch(0.15 0 0)',
      },
    },
    surface: {
      radius: '0px',
      borderWidth: '3px',
      borderColor: 'var(--border)',
      shadow: '4px 4px 0 0 var(--border)',
    },
  },
];

export function getThemePreset(name: string): ThemePreset {
  const preset = THEME_PRESETS.find((t) => t.name === name);
  if (!preset) {
    return THEME_PRESETS[0] as ThemePreset;
  }
  return preset;
}

export function getThemeSurface(name: string): ThemeSurface {
  return getThemePreset(name).surface ?? DEFAULT_SURFACE;
}
