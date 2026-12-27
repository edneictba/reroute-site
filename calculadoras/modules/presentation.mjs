// Presentation only: does not change the app's daily estimate or rounding.
export function organizeWater(totalMl) {
  if (!Number.isSafeInteger(totalMl) || totalMl <= 0) throw new RangeError('total');
  const third = Math.floor(totalMl / 3);
  return { cupMl: 250, fullCups: Math.floor(totalMl / 250), remainderMl: totalMl % 250,
    periodsMl: [third, third, totalMl - third * 2] };
}
export const detailsCopy = {
  pt: {
    informed: 'Peso informado', reference: 'Peso de referência usado',
    weightChanged: 'A regra do aplicativo limita o peso de referência ao equivalente a IMC 30 (30 × altura em metros²). Por isso ele difere do peso informado. Não é seu peso ideal nem uma recomendação para emagrecer.',
    weightSame: 'Neste cálculo, o peso de referência coincide com o peso informado. Nenhuma redução foi aplicada.',
    weightPrecision: 'O peso de referência é exibido com até duas casas decimais; o cálculo usa o valor sem arredondar.',
    notPrescription: 'Esta estimativa não é uma prescrição nutricional individualizada.',
    organization: 'Organização aproximada do dia',
    cups: 'Equivalência ilustrativa em copos de 250 mL', cupWord: 'copos', plus: 'mais',
    periods: ['Manhã', 'Tarde', 'Noite'], total: 'Total da estimativa',
    waterNote: 'Copos e períodos são apenas sugestões aproximadas de organização, não uma ordem para beber água pura. Os volumes abaixo somam a estimativa diária; redistribua conforme sua rotina e orientação profissional.',
    classification: 'Posição na faixa de referência', shortIntro: ['Referência educativa do aplicativo, sem prescrição alimentar.', 'Estimativa educativa de organização, sem obrigação de consumo.', 'Peso e altura em um indicador de triagem, sem diagnóstico.']
  },
  en: {
    informed: 'Weight entered', reference: 'Reference weight used',
    weightChanged: 'The app caps reference weight at the equivalent of BMI 30 (30 × height in metres²). This is why it differs from the entered weight. It is not your ideal weight or a weight-loss recommendation.',
    weightSame: 'For this calculation, reference weight matches the entered weight. No reduction was applied.',
    weightPrecision: 'Reference weight is shown to at most two decimal places; the calculation uses its unrounded value.',
    notPrescription: 'This estimate is not an individual nutritional prescription.',
    organization: 'Approximate daily organisation', cups: 'Illustrative equivalent in 250 mL glasses', cupWord: 'glasses', plus: 'plus',
    periods: ['Morning', 'Afternoon', 'Evening'], total: 'Total estimate',
    waterNote: 'Glasses and periods are approximate planning suggestions, not an instruction to drink plain water. The volumes add up to the daily estimate; redistribute them according to your routine and professional advice.',
    classification: 'Position in the reference range', shortIntro: ['The app’s educational reference, not a dietary prescription.', 'An educational planning estimate, not a drinking requirement.', 'A weight-to-height screening indicator, not a diagnosis.']
  },
  es: {
    informed: 'Peso introducido', reference: 'Peso de referencia utilizado',
    weightChanged: 'La aplicación limita el peso de referencia al equivalente de IMC 30 (30 × altura en metros²). Por eso difiere del peso introducido. No es tu peso ideal ni una recomendación para adelgazar.',
    weightSame: 'En este cálculo, el peso de referencia coincide con el peso introducido. No se aplicó ninguna reducción.',
    weightPrecision: 'El peso de referencia se muestra con hasta dos decimales; el cálculo usa el valor sin redondear.',
    notPrescription: 'Esta estimación no es una prescripción nutricional individualizada.',
    organization: 'Organización aproximada del día', cups: 'Equivalencia ilustrativa en vasos de 250 mL', cupWord: 'vasos', plus: 'más',
    periods: ['Mañana', 'Tarde', 'Noche'], total: 'Total de la estimación',
    waterNote: 'Los vasos y períodos son sugerencias aproximadas de organización, no una orden de beber agua pura. Los volúmenes suman la estimación diaria; redistribúyelos según tu rutina y orientación profesional.',
    classification: 'Posición en el intervalo de referencia', shortIntro: ['Referencia educativa de la aplicación, sin prescripción alimentaria.', 'Estimación educativa de organización, sin obligación de consumo.', 'Un indicador de cribado de peso y altura, sin diagnóstico.']
  }
};
