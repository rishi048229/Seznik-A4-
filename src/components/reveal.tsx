import { useRef } from 'react';
import { View, type LayoutChangeEvent, type ViewInstance, type ViewProps } from 'react-native';

import { useScreenScroll } from '@/components/screen';

/**
 * Wrap anything that appears lower on the page after a tap (a list of matches, a result). When it first
 * shows, the page scrolls so it can be seen above the keyboard and the pinned buttons.
 * `top` puts it at the top of the page, for lists that are followed by a keyboard.
 */
export function RevealOnMount({ top = false, ...rest }: ViewProps & { top?: boolean }) {
  const { scrollToView, showView } = useScreenScroll();
  const shown = useRef(false);
  function onLayout(event: LayoutChangeEvent) {
    if (shown.current) return;
    shown.current = true;
    const view = event.currentTarget as unknown as ViewInstance;
    if (top) scrollToView(view);
    else showView(view);
  }
  return <View onLayout={onLayout} {...rest} />;
}
