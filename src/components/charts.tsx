import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { Colors } from '@/constants/theme';
import { formatNumber, niceMax, type Datum } from '@/lib/stats';

const CHART_HEIGHT = 170;
const AXIS_WIDTH = 46;
const TICKS = 4;

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

function EmptyChart() {
  return (
    <View style={[styles.empty, { height: CHART_HEIGHT }]}>
      <Text style={styles.emptyText}>Pas encore de données</Text>
    </View>
  );
}

/** Vertical bar chart. Tap a bar to see its exact value. */
export function BarChart({ title, data, unit }: { title: string; data: Datum[]; unit: string }) {
  const [selected, setSelected] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <ChartCard title={title}>
        <EmptyChart />
      </ChartCard>
    );
  }

  const max = niceMax(Math.max(...data.map((d) => d.value)));
  const ticks = Array.from({ length: TICKS + 1 }, (_, i) => (max / TICKS) * i);

  return (
    <ChartCard title={title}>
      <View style={styles.row}>
        <View style={[styles.yAxis, { height: CHART_HEIGHT }]}>
          {ticks.map((t) => (
            <Text key={t} style={[styles.axisLabel, styles.yLabel, { bottom: (t / max) * CHART_HEIGHT - 7 }]}>
              {formatNumber(t)}
            </Text>
          ))}
        </View>

        <View style={{ flex: 1 }}>
          <View style={[styles.plot, { height: CHART_HEIGHT }]}>
            {ticks.map((t) => (
              <View key={t} style={[styles.gridLine, { bottom: (t / max) * CHART_HEIGHT }]} />
            ))}
            {data.map((d, i) => {
              const h = Math.max((d.value / max) * CHART_HEIGHT, 2);
              const isSelected = selected === i;
              return (
                <Pressable
                  key={d.label}
                  style={styles.barSlot}
                  onPress={() => setSelected(isSelected ? null : i)}>
                  {isSelected && (
                    <View style={[styles.tooltipWrap, { bottom: h + 6 }]}>
                      <View style={styles.tooltip}>
                        <Text style={styles.tooltipText}>
                          {d.label}: {formatNumber(d.value)} {unit}
                        </Text>
                      </View>
                    </View>
                  )}
                  <View
                    style={[
                      styles.bar,
                      { height: h },
                      isSelected && { backgroundColor: Colors.primarySoft, borderColor: Colors.primary },
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>
          <View style={styles.xLabels}>
            {data.map((d) => (
              <Text key={d.label} style={[styles.axisLabel, styles.xLabel]}>
                {d.label}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </ChartCard>
  );
}

/** Smooth area line chart, drawn with react-native-svg. */
export function LineChart({ title, data }: { title: string; data: Datum[] }) {
  const [width, setWidth] = useState(0);

  if (data.length === 0) {
    return (
      <ChartCard title={title}>
        <EmptyChart />
      </ChartCard>
    );
  }

  const values = data.map((d) => d.value);
  const max = niceMax(Math.max(...values));
  const ticks = Array.from({ length: TICKS + 1 }, (_, i) => (max / TICKS) * i);

  const padRight = 14;
  const padTop = 8;
  const labelSpace = 40;
  const plotW = Math.max(width - AXIS_WIDTH - padRight, 1);
  const plotH = CHART_HEIGHT;
  const height = padTop + plotH + labelSpace;

  const x = (i: number) => AXIS_WIDTH + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
  const y = (v: number) => padTop + plotH - (v / max) * plotH;

  let line = `M ${x(0)} ${y(values[0])}`;
  for (let i = 1; i < values.length; i++) {
    const cx = (x(i - 1) + x(i)) / 2;
    line += ` C ${cx} ${y(values[i - 1])}, ${cx} ${y(values[i])}, ${x(i)} ${y(values[i])}`;
  }
  const bottom = padTop + plotH;
  const area = `${line} L ${x(values.length - 1)} ${bottom} L ${x(0)} ${bottom} Z`;

  const labelStep = Math.ceil(data.length / 6);

  return (
    <ChartCard title={title}>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
        {width > 0 && (
          <Svg width={width} height={height}>
            {ticks.map((t) => (
              <Line
                key={`g${t}`}
                x1={AXIS_WIDTH}
                x2={AXIS_WIDTH + plotW}
                y1={y(t)}
                y2={y(t)}
                stroke={Colors.border}
                strokeWidth={1}
              />
            ))}
            {ticks.map((t) => (
              <SvgText
                key={`t${t}`}
                x={AXIS_WIDTH - 6}
                y={y(t) + 4}
                fontSize={11}
                fill={Colors.muted}
                textAnchor="end">
                {formatNumber(t)}
              </SvgText>
            ))}
            <Path d={area} fill={Colors.bar} fillOpacity={0.7} />
            <Path d={line} stroke={Colors.barStroke} strokeWidth={2} fill="none" />
            {data.map((d, i) => (
              <Circle key={`p${i}`} cx={x(i)} cy={y(d.value)} r={4} fill={Colors.barStroke} />
            ))}
            {data.map((d, i) =>
              i % labelStep === 0 || i === data.length - 1 ? (
                <SvgText
                  key={`l${i}`}
                  x={x(i)}
                  y={bottom + 16}
                  fontSize={10}
                  fill={Colors.muted}
                  textAnchor="end"
                  transform={`rotate(-25, ${x(i)}, ${bottom + 16})`}>
                  {d.label}
                </SvgText>
              ) : null,
            )}
          </Svg>
        )}
      </View>
    </ChartCard>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 16, paddingTop: 20 },
  cardTitle: { fontSize: 16, color: Colors.text, marginBottom: 12, marginLeft: 8 },
  row: { flexDirection: 'row' },
  yAxis: { width: AXIS_WIDTH, position: 'relative' },
  axisLabel: { fontSize: 11, color: Colors.muted },
  yLabel: { position: 'absolute', right: 6 },
  plot: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderLeftWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.border,
    gap: 6,
    paddingHorizontal: 4,
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: Colors.border,
  },
  barSlot: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'stretch' },
  bar: {
    backgroundColor: Colors.bar,
    borderWidth: 1.5,
    borderColor: Colors.barStroke,
  },
  tooltipWrap: {
    position: 'absolute',
    left: -60,
    right: -60,
    alignItems: 'center',
    zIndex: 2,
  },
  tooltip: {
    backgroundColor: '#222',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    zIndex: 2,
  },
  tooltipText: { color: '#FFF', fontSize: 12 },
  xLabels: { flexDirection: 'row', gap: 6, paddingHorizontal: 4, marginTop: 6 },
  xLabel: { flex: 1, textAlign: 'center' },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 8,
  },
  emptyText: { color: Colors.muted },
});
