import { G, Path, Rect, Svg } from 'react-native-svg';

import { Brand } from '@/constants/theme';
import { A4_PATHS, A4_X, LOGO_HEIGHT, PILL, PILL_RATIO, WORDMARK_PATHS, WORDMARK_WIDTH } from '@/lib/brand-paths';

type WordmarkProps = { height?: number; color?: string };

/** The SEZNIK wordmark. Brand green on light surfaces, white on green. */
export function SeznikWordmark({ height = 22, color = Brand.green }: WordmarkProps) {
  return (
    <Svg width={(height * WORDMARK_WIDTH) / LOGO_HEIGHT} height={height} viewBox={`0 0 ${WORDMARK_WIDTH} ${LOGO_HEIGHT}`}>
      {WORDMARK_PATHS.map((d) => (
        <Path key={d} d={d} fill={color} />
      ))}
    </Svg>
  );
}

type PillProps = {
  height?: number;
  /** The pill itself; "none" leaves only the letters. */
  fill?: string;
  name?: string;
  a4?: string;
};

/** The Seznik A4 pill: the logo inside the app. */
export function SeznikPill({ height = 32, fill = Brand.green, name = Brand.white, a4 = name }: PillProps) {
  return (
    <Svg width={height * PILL_RATIO} height={height} viewBox={`0 0 ${PILL.width} ${PILL.height}`} accessibilityRole="image" accessibilityLabel="Seznik A4">
      {fill === 'none' ? null : <Rect width={PILL.width} height={PILL.height} rx={PILL.height / 2} fill={fill} />}
      <G transform={`translate(${PILL.x} ${PILL.y})`}>
        {WORDMARK_PATHS.map((d) => (
          <Path key={d} d={d} fill={name} />
        ))}
        <G transform={`translate(${A4_X} 0)`}>
          {A4_PATHS.map((d) => (
            <Path key={d} d={d} fill={a4} fillRule="evenodd" />
          ))}
        </G>
      </G>
    </Svg>
  );
}

/** A4 alone, for places too small for the full name (the seal already spells it around the edge). */
export function A4Glyph({ width = 24, color = Brand.green }: { width?: number; color?: string }) {
  return (
    <Svg width={width} height={(width * LOGO_HEIGHT) / 467.4} viewBox={`0 0 467.4 ${LOGO_HEIGHT}`}>
      {A4_PATHS.map((d) => (
        <Path key={d} d={d} fill={color} fillRule="evenodd" />
      ))}
    </Svg>
  );
}
