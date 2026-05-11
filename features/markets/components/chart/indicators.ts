import type { Bar } from 'oakscriptjs';
import {
  SMA,
  EMA,
  DEMA,
  TEMA,
  HMA,
  VWMA,
  BollingerBands,
  KeltnerChannels,
  DonchianChannels,
  IchimokuCloud,
  ParabolicSAR,
  Supertrend,
  RSI,
  Stochastic,
  StochRSI,
  CCI,
  WilliamsPercentRange,
  AwesomeOscillator,
  MACD,
  Momentum,
  ROC,
  TRIX,
  ElderForceIndex,
  OBV,
  MFI,
  ChaikinMF,
  ADX,
  ATR,
  BBBandWidth,
} from 'lightweight-charts-indicators';

type TimeValue = { time: number; value: number };

type PlotMap = Record<string, TimeValue[]>;

type IndicatorOutput = {
  plots: PlotMap;
  metadata: { title: string; shortTitle: string; overlay: boolean };
};

export type IndicatorConfig = {
  id: string;
  label: string;
  shortLabel: string;
  category:
    | 'overlay'
    | 'oscillator'
    | 'volume'
    | 'momentum'
    | 'trend'
    | 'volatility';
  overlay: boolean;
  defaultInputs: Record<string, number | string>;
  plotColors: string[];
  calculate: (bars: Bar[]) => IndicatorOutput;
};

function calc(
  indicator: { calculate: (bars: Bar[], inputs?: any) => any },
  inputs: Record<string, unknown>,
): (bars: Bar[]) => IndicatorOutput {
  return (bars) => indicator.calculate(bars, inputs) as IndicatorOutput;
}

export const STANDARD_INDICATORS: IndicatorConfig[] = [
  // ── Overlay ──────────────────────────────────────────────
  {
    id: 'sma',
    label: 'Simple Moving Average',
    shortLabel: 'SMA',
    category: 'overlay',
    overlay: true,
    defaultInputs: { len: 20, src: 'close' },
    plotColors: ['#2962FF'],
    calculate: calc(SMA, { len: 20, src: 'close' }),
  },
  {
    id: 'ema-9',
    label: 'Exponential Moving Average (9)',
    shortLabel: 'EMA 9',
    category: 'overlay',
    overlay: true,
    defaultInputs: { len: 9, src: 'close' },
    plotColors: ['#F59E0B'],
    calculate: calc(EMA, { len: 9, src: 'close' }),
  },
  {
    id: 'ema-21',
    label: 'Exponential Moving Average (21)',
    shortLabel: 'EMA 21',
    category: 'overlay',
    overlay: true,
    defaultInputs: { len: 21, src: 'close' },
    plotColors: ['#3B82F6'],
    calculate: calc(EMA, { len: 21, src: 'close' }),
  },
  {
    id: 'dema',
    label: 'Double EMA',
    shortLabel: 'DEMA',
    category: 'overlay',
    overlay: true,
    defaultInputs: { len: 20, src: 'close' },
    plotColors: ['#8B5CF6'],
    calculate: calc(DEMA, { len: 20, src: 'close' }),
  },
  {
    id: 'tema',
    label: 'Triple EMA',
    shortLabel: 'TEMA',
    category: 'overlay',
    overlay: true,
    defaultInputs: { len: 20, src: 'close' },
    plotColors: ['#EC4899'],
    calculate: calc(TEMA, { len: 20, src: 'close' }),
  },
  {
    id: 'hma',
    label: 'Hull Moving Average',
    shortLabel: 'HMA',
    category: 'overlay',
    overlay: true,
    defaultInputs: { len: 14, src: 'close' },
    plotColors: ['#06B6D4'],
    calculate: calc(HMA, { len: 14, src: 'close' }),
  },
  {
    id: 'vwma',
    label: 'Volume Weighted MA',
    shortLabel: 'VWMA',
    category: 'overlay',
    overlay: true,
    defaultInputs: { len: 20, src: 'close' },
    plotColors: ['#14B8A6'],
    calculate: calc(VWMA, { len: 20, src: 'close' }),
  },
  {
    id: 'bb',
    label: 'Bollinger Bands',
    shortLabel: 'BB',
    category: 'overlay',
    overlay: true,
    defaultInputs: { length: 20, mult: 2 },
    plotColors: ['#787B86', '#FF6D00', '#787B86'],
    calculate: calc(BollingerBands, { length: 20, mult: 2 }),
  },
  {
    id: 'keltner',
    label: 'Keltner Channels',
    shortLabel: 'KC',
    category: 'overlay',
    overlay: true,
    defaultInputs: { length: 20, mult: 1.5 },
    plotColors: ['#787B86', '#26A69A', '#787B86'],
    calculate: calc(KeltnerChannels, { length: 20, mult: 1.5 }),
  },
  {
    id: 'donchian',
    label: 'Donchian Channels',
    shortLabel: 'DC',
    category: 'overlay',
    overlay: true,
    defaultInputs: { length: 20 },
    plotColors: ['#2962FF', '#787B86', '#2962FF'],
    calculate: calc(DonchianChannels, { length: 20 }),
  },
  {
    id: 'ichimoku',
    label: 'Ichimoku Cloud',
    shortLabel: 'Ichimoku',
    category: 'overlay',
    overlay: true,
    defaultInputs: {
      conversionPeriods: 9,
      basePeriods: 26,
      laggingSpan2Periods: 52,
      displacement: 26,
    },
    plotColors: ['#2962FF', '#EF5350', '#26A69A', '#EF5350', '#7E57C2'],
    calculate: calc(IchimokuCloud, {
      conversionPeriods: 9,
      basePeriods: 26,
      laggingSpan2Periods: 52,
      displacement: 26,
    }),
  },
  {
    id: 'psar',
    label: 'Parabolic SAR',
    shortLabel: 'PSAR',
    category: 'overlay',
    overlay: true,
    defaultInputs: { start: 0.02, increment: 0.02, maximum: 0.2 },
    plotColors: ['#FFD54F'],
    calculate: calc(ParabolicSAR, {
      start: 0.02,
      increment: 0.02,
      maximum: 0.2,
    }),
  },
  {
    id: 'supertrend',
    label: 'Supertrend',
    shortLabel: 'ST',
    category: 'overlay',
    overlay: true,
    defaultInputs: { atrPeriod: 10, factor: 3 },
    plotColors: ['#26A69A', '#EF5350'],
    calculate: calc(Supertrend, { atrPeriod: 10, factor: 3 }),
  },

  // ── Oscillator ───────────────────────────────────────────
  {
    id: 'rsi',
    label: 'Relative Strength Index',
    shortLabel: 'RSI',
    category: 'oscillator',
    overlay: false,
    defaultInputs: { length: 14, src: 'close' },
    plotColors: ['#7E57C2'],
    calculate: calc(RSI, { length: 14, src: 'close' }),
  },
  {
    id: 'stoch',
    label: 'Stochastic',
    shortLabel: 'Stoch',
    category: 'oscillator',
    overlay: false,
    defaultInputs: { periodK: 14, smoothK: 3, periodD: 3 },
    plotColors: ['#2962FF', '#FF6D00'],
    calculate: calc(Stochastic, { periodK: 14, smoothK: 3, periodD: 3 }),
  },
  {
    id: 'stochrsi',
    label: 'Stochastic RSI',
    shortLabel: 'StochRSI',
    category: 'oscillator',
    overlay: false,
    defaultInputs: { lengthRSI: 14, lengthStoch: 14, smoothK: 3, smoothD: 3 },
    plotColors: ['#2962FF', '#FF6D00'],
    calculate: calc(StochRSI, {
      lengthRSI: 14,
      lengthStoch: 14,
      smoothK: 3,
      smoothD: 3,
    }),
  },
  {
    id: 'cci',
    label: 'Commodity Channel Index',
    shortLabel: 'CCI',
    category: 'oscillator',
    overlay: false,
    defaultInputs: { length: 20, src: 'close' },
    plotColors: ['#2962FF'],
    calculate: calc(CCI, { length: 20, src: 'close' }),
  },
  {
    id: 'willr',
    label: 'Williams %R',
    shortLabel: 'W%R',
    category: 'oscillator',
    overlay: false,
    defaultInputs: { length: 14 },
    plotColors: ['#7E57C2'],
    calculate: calc(WilliamsPercentRange, { length: 14 }),
  },
  {
    id: 'ao',
    label: 'Awesome Oscillator',
    shortLabel: 'AO',
    category: 'oscillator',
    overlay: false,
    defaultInputs: {},
    plotColors: ['#26A69A', '#EF5350'],
    calculate: calc(AwesomeOscillator, {}),
  },

  // ── Momentum ─────────────────────────────────────────────
  {
    id: 'macd',
    label: 'MACD',
    shortLabel: 'MACD',
    category: 'momentum',
    overlay: false,
    defaultInputs: { fastLength: 12, slowLength: 26, signalLength: 9 },
    plotColors: ['#2962FF', '#FF6D00', '#26A69A'],
    calculate: calc(MACD, {
      fastLength: 12,
      slowLength: 26,
      signalLength: 9,
    }),
  },
  {
    id: 'mom',
    label: 'Momentum',
    shortLabel: 'MOM',
    category: 'momentum',
    overlay: false,
    defaultInputs: { length: 10, src: 'close' },
    plotColors: ['#2962FF'],
    calculate: calc(Momentum, { length: 10, src: 'close' }),
  },
  {
    id: 'roc',
    label: 'Rate of Change',
    shortLabel: 'ROC',
    category: 'momentum',
    overlay: false,
    defaultInputs: { length: 10, src: 'close' },
    plotColors: ['#2962FF'],
    calculate: calc(ROC, { length: 10, src: 'close' }),
  },
  {
    id: 'trix',
    label: 'TRIX',
    shortLabel: 'TRIX',
    category: 'momentum',
    overlay: false,
    defaultInputs: { length: 18, src: 'close' },
    plotColors: ['#7E57C2'],
    calculate: calc(TRIX, { length: 18, src: 'close' }),
  },
  {
    id: 'efi',
    label: 'Elder Force Index',
    shortLabel: 'EFI',
    category: 'momentum',
    overlay: false,
    defaultInputs: { length: 13 },
    plotColors: ['#2962FF'],
    calculate: calc(ElderForceIndex, { length: 13 }),
  },

  // ── Volume ───────────────────────────────────────────────
  {
    id: 'obv',
    label: 'On Balance Volume',
    shortLabel: 'OBV',
    category: 'volume',
    overlay: false,
    defaultInputs: {},
    plotColors: ['#2962FF'],
    calculate: calc(OBV, {}),
  },
  {
    id: 'mfi',
    label: 'Money Flow Index',
    shortLabel: 'MFI',
    category: 'volume',
    overlay: false,
    defaultInputs: { length: 14 },
    plotColors: ['#7E57C2'],
    calculate: calc(MFI, { length: 14 }),
  },
  {
    id: 'cmf',
    label: 'Chaikin Money Flow',
    shortLabel: 'CMF',
    category: 'volume',
    overlay: false,
    defaultInputs: { length: 20 },
    plotColors: ['#2962FF'],
    calculate: calc(ChaikinMF, { length: 20 }),
  },

  // ── Trend ────────────────────────────────────────────────
  {
    id: 'adx',
    label: 'Average Directional Index',
    shortLabel: 'ADX',
    category: 'trend',
    overlay: false,
    defaultInputs: { adxSmoothing: 14, diLength: 14 },
    plotColors: ['#F59E0B', '#26A69A', '#EF5350'],
    calculate: calc(ADX, { adxSmoothing: 14, diLength: 14 }),
  },

  // ── Volatility ───────────────────────────────────────────
  {
    id: 'atr',
    label: 'Average True Range',
    shortLabel: 'ATR',
    category: 'volatility',
    overlay: false,
    defaultInputs: { length: 14 },
    plotColors: ['#F59E0B'],
    calculate: calc(ATR, { length: 14 }),
  },
  {
    id: 'bbw',
    label: 'Bollinger BandWidth',
    shortLabel: 'BBW',
    category: 'volatility',
    overlay: false,
    defaultInputs: { length: 20, mult: 2 },
    plotColors: ['#7E57C2'],
    calculate: calc(BBBandWidth, { length: 20, mult: 2 }),
  },
];

export function getIndicatorsByCategory(): Record<string, IndicatorConfig[]> {
  const grouped: Record<string, IndicatorConfig[]> = {};
  for (const ind of STANDARD_INDICATORS) {
    (grouped[ind.category] ??= []).push(ind);
  }
  return grouped;
}

export function computeIndicator(
  id: string,
  bars: Bar[],
): {
  plots: PlotMap;
  metadata: { title: string; shortTitle: string; overlay: boolean };
  plotColors: string[];
} | null {
  const config = STANDARD_INDICATORS.find((ind) => ind.id === id);
  if (!config) return null;
  const result = config.calculate(bars);
  return { ...result, plotColors: config.plotColors };
}
