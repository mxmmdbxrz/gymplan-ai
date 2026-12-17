/**
 * A small line chart drawn with SVG (estimated max per exercise, body weight).
 * Points are evenly spaced by date order; the newest point is gold.
 */
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';

import { colors, fonts } from './theme';
import { Txt } from './ui';

export interface ChartPoint {
  /** Unix ms */
  x: number;
  y: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function LineChart({
  points,
  width,
  height = 140,
  format = (v: number) => String(Math.round(v)),
  accessibilityLabel,
}: {
  points: ChartPoint[];
  width: number;
  height?: number;
  format?: (value: number) => string;
  accessibilityLabel: string;
}) {
  if (points.length === 0) {
    return (
      <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
        <Txt color={colors.muted}>No data yet</Txt>
      </View>
    );
  }
  const padLeft = 34;
  const padRight = 10;
  const padTop = 10;
  const padBottom = 26;
  const ys = points.map((p) => p.y);
  let min = Math.min(...ys);
  let max = Math.max(...ys);
  if (max - min < 1) {
    min -= 1;
    max += 1;
  }
  const mid = (min + max) / 2;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const xAt = (i: number) => padLeft + 6 + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * (plotW - 12));
  const yAt = (v: number) => padTop + (1 - (v - min) / (max - min)) * plotH;
  const coords = points.map((p, i) => `${xAt(i).toFixed(1)},${yAt(p.y).toFixed(1)}`).join(' ');
  const day = (t: number) => {
    const d = new Date(t);
    return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  };
  const label = { fontSize: 11, fontFamily: fonts.semibold, fill: colors.muted } as const;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <Svg width={width} height={height}>
        <Line x1={padLeft} y1={padTop} x2={width - padRight} y2={padTop} stroke={colors.hairline} strokeWidth={1} strokeDasharray="3 4" />
        <Line x1={padLeft} y1={yAt(mid)} x2={width - padRight} y2={yAt(mid)} stroke={colors.hairline} strokeWidth={1} strokeDasharray="3 4" />
        <Line x1={padLeft} y1={padTop + plotH} x2={width - padRight} y2={padTop + plotH} stroke={colors.ink} strokeWidth={1.5} />
        <SvgText x={padLeft - 6} y={padTop + 4} textAnchor="end" {...label}>
          {format(max)}
        </SvgText>
        <SvgText x={padLeft - 6} y={yAt(mid) + 4} textAnchor="end" {...label}>
          {format(mid)}
        </SvgText>
        <SvgText x={padLeft - 6} y={padTop + plotH + 4} textAnchor="end" {...label}>
          {format(min)}
        </SvgText>
        <SvgText x={xAt(0)} y={height - 6} {...label}>
          {day(points[0].x)}
        </SvgText>
        {points.length > 1 ? (
          <SvgText x={xAt(points.length - 1)} y={height - 6} textAnchor="end" {...label}>
            {day(points[points.length - 1].x)}
          </SvgText>
        ) : null}
        {points.length > 1 ? (
          <Polyline points={coords} fill="none" stroke={colors.ink} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        ) : null}
        {points.map((p, i) => {
          const lastPoint = i === points.length - 1;
          return (
            <Circle
              key={i}
              cx={xAt(i)}
              cy={yAt(p.y)}
              r={lastPoint ? 5 : 3.5}
              fill={lastPoint ? colors.gold : colors.card}
              stroke={colors.ink}
              strokeWidth={2}
            />
          );
        })}
      </Svg>
    </View>
  );
}
