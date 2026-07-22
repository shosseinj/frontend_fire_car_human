import type { Preview } from '@storybook/react';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';

const preview: Preview = {
  parameters: {
    actions: { argTypesRegex: '^on[A-Z].*' },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      element: '#storybook-root',
      config: {
        rules: [
          {
            id: 'color-contrast',
            enabled: true,
          },
        ],
      },
      options: {},
    },
    layout: 'fullscreen',
  },
  globalTypes: {
    locale: {
      name: 'Locale',
      description: 'Demo language direction and labels',
      defaultValue: 'fa',
      toolbar: {
        icon: 'globe',
        items: [
          { value: 'fa', title: 'فارسی' },
          { value: 'en', title: 'English' },
        ],
      },
    },
  },
};

export default preview;
