import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { Colors } from '@/constants/theme';
import { AI_MARKS, GEMINI_GLOWS, type AiMark as Mark } from '@/lib/ai-marks';

/** The mark of an AI app people can connect. */
export function AiMark({ id, size = 26, ink = Colors.light.text }: { id: Mark; size?: number; ink?: string }) {
  const { d, color } = AI_MARKS[id];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {id === 'gemini' ? (
        <Defs>
          {GEMINI_GLOWS.map((g, i) => (
            <LinearGradient key={g.color} id={`gemini${i}`} gradientUnits="userSpaceOnUse" x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2}>
              <Stop offset={0} stopColor={g.color} stopOpacity={1} />
              <Stop offset={g.end} stopColor={g.color} stopOpacity={0} />
            </LinearGradient>
          ))}
        </Defs>
      ) : null}
      <Path d={d} fill={color ?? ink} fillRule="evenodd" />
      {id === 'gemini' ? GEMINI_GLOWS.map((g, i) => <Path key={g.color} d={d} fill={`url(#gemini${i})`} />) : null}
    </Svg>
  );
}
