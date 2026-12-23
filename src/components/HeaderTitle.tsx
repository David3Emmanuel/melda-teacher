import { Text } from 'react-native';
import { color, headingCovers, headingFamily, weight } from 'melda-shared/ui/tokens';

/**
 * The top bar's title. Set in one face as a whole: a name with a letter the heading
 * typeface lacks, such as Ọ, falls back to the system face rather than mixing two.
 */
export function HeaderTitle({ children }: { children: string }) {
  const covered = headingCovers(children);
  return (
    <Text
      role="heading"
      aria-level={1}
      numberOfLines={1}
      style={{
        color: color.ink,
        fontSize: 18,
        fontFamily: covered ? headingFamily : 'System',
        fontWeight: covered ? undefined : weight.bold,
      }}
    >
      {children}
    </Text>
  );
}
