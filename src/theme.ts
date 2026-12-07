import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Modal,
  NativeSelect,
  Paper,
  Textarea,
  TextInput,
  createTheme,
  type MantineColorShade,
} from '@mantine/core';
import { generateColors } from '@mantine/colors-generator';
import type { Theme } from './types';

/** Mantine theme for a planner template: its accent becomes the primary colour. */
export function buildTheme(t: Theme) {
  const brand = generateColors(t.accent);
  const exact = brand.findIndex((c) => c.toLowerCase() === t.accent.toLowerCase());
  const shade = (exact >= 5 ? exact : 7) as MantineColorShade;

  return createTheme({
    primaryColor: 'brand',
    primaryShade: { light: shade, dark: shade },
    colors: { brand, gold: generateColors(t.gold) },
    fontFamily: "'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', sans-serif",
    headings: { fontFamily: "'Be Vietnam Pro', system-ui, -apple-system, sans-serif", fontWeight: '700' },
    defaultRadius: 'md',
    cursorType: 'pointer',
    respectReducedMotion: true,
    components: {
      Card: Card.extend({ defaultProps: { withBorder: true, radius: 'lg', shadow: 'xs' } }),
      Paper: Paper.extend({ defaultProps: { radius: 'md' } }),
      Modal: Modal.extend({ defaultProps: { centered: true, radius: 'lg', overlayProps: { blur: 2 } } }),
      Button: Button.extend({ defaultProps: { radius: 'md' } }),
      ActionIcon: ActionIcon.extend({ defaultProps: { radius: 'md' } }),
      Badge: Badge.extend({ defaultProps: { radius: 'sm' }, styles: { root: { textTransform: 'none' } } }),
      TextInput: TextInput.extend({ defaultProps: { radius: 'md' } }),
      Textarea: Textarea.extend({ defaultProps: { radius: 'md' } }),
      NativeSelect: NativeSelect.extend({ defaultProps: { radius: 'md' } }),
    },
  });
}
