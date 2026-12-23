// What students will see for a field that holds Markdown or LaTeX. Renders
// nothing for plain prose, so ordinary text does not show up twice.

import { useDeferredValue } from 'react';
import { View } from 'react-native';
import { RichText, Txt } from 'melda-shared/ui/components';
import { color, radius, sp, weight } from 'melda-shared/ui/tokens';

const MARKUP = /\$|\\\(|\\\[|\*|^\s*(#{1,6}|[-+]|\d{1,3}[.)])\s/m;

export function Preview({ children }: { children: string }) {
  // Deferred so typing never waits on the maths renderer.
  const text = useDeferredValue(children);
  if (!MARKUP.test(text)) return null;
  return (
    <View
      style={{
        marginTop: sp.xs,
        padding: sp.md,
        gap: sp.xs,
        borderRadius: radius.md,
        backgroundColor: color.card,
        borderWidth: 1,
        borderColor: color.border,
      }}
    >
      <Txt variant="tiny" c={color.inkMuted} w={weight.semibold}>
        Students will see
      </Txt>
      <RichText>{text}</RichText>
    </View>
  );
}
