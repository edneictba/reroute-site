// Educational counterparts of the current app. No persistence or network.
export const limits = Object.freeze({ weight: [20, 400], height: [80, 250] });
export function parseMeasure(text, field) {
  if (typeof text !== 'string' || !/^\d+(?:[.,]\d)?$/.test(text.trim())) throw new RangeError('number');
  const value = Number(text.trim().replace(',', '.'));
  if (!Number.isFinite(value) || value <= 0) throw new RangeError('number');
  const range = limits[field];
  if (!range || value < range[0] || value > range[1]) throw new RangeError('range');
  return value;
}
export function classifyBmi(value) {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError('number');
  if (value < 18.5) return 0;
  if (value < 25) return 1;
  if (value < 30) return 2;
  if (value < 35) return 3;
  if (value < 40) return 4;
  return 5;
}
export function calculate(kind, weightText, heightText) {
  const weight = parseMeasure(weightText, 'weight');
  const height = parseMeasure(heightText, 'height');
  const metres = height / 100;
  const bmi = weight / (metres ** 2);
  // App uses actual weight below BMI 30 and 30*h² otherwise. Not an ideal weight.
  const reference = bmi < 30 ? weight : 30 * (metres ** 2);
  if (kind === 'proteina') return { value: Math.round(reference * 1.2), reference, capped: bmi >= 30, bmi };
  if (kind === 'agua') return { value: Math.round(reference * 30), reference, capped: bmi >= 30, bmi };
  if (kind === 'imc') return { value: bmi, category: classifyBmi(bmi), bmi };
  throw new RangeError('kind');
}
