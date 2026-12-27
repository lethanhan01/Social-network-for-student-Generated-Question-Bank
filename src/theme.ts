import {
  createTheme,
  DEFAULT_THEME,
  type DefaultMantineColor,
  type MantineColorsTuple,
} from '@mantine/core'
import interactions from './styles/interactions.module.css'
import { vietnameseOptionsFilter } from './utils/vietnamese-search'

export type SemanticColor = 'brand' | 'success' | 'warning' | 'danger' | 'neutral'

declare module '@mantine/core' {
  export interface MantineThemeColorsOverride {
    colors: Record<SemanticColor | DefaultMantineColor, MantineColorsTuple>
  }
}

export const theme = createTheme({
  primaryColor: 'brand',
  focusClassName: interactions.focusRing,
  colors: {
    brand: DEFAULT_THEME.colors.blue,
    success: DEFAULT_THEME.colors.green,
    warning: DEFAULT_THEME.colors.yellow,
    danger: DEFAULT_THEME.colors.red,
    neutral: DEFAULT_THEME.colors.gray,
  },
  fontFamily: "'Be Vietnam Pro', ui-sans-serif, system-ui, sans-serif",
  fontFamilyMonospace: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  defaultRadius: 'md',
  components: {
    Blockquote: {
      defaultProps: {
        icon: null,
      },
    },
    Select: {
      defaultProps: {
        filter: vietnameseOptionsFilter,
      },
    },
    MultiSelect: {
      defaultProps: {
        filter: vietnameseOptionsFilter,
      },
    },
  },
})
