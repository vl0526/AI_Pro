export * from './types';
export { happyState } from './happy';
export { sadState } from './sad';
export { scaredState } from './scared';
export { angryState } from './angry';
export { disgustedState } from './disgusted';
export { surprisedState } from './surprised';
export { normalState } from './normal';
export { coolState } from './cool';

export { tongueOutState } from './tongueOut';
export { sweatState } from './sweat';
export { shyState } from './shy';
export { smirkState } from './smirk';

// Retain confused and winking for compatibility if needed

import { ExpressionState } from './types';

export const confusedState: ExpressionState = {
  targetMouthCurve: -0.2,
  targetEyeTiltL: 0.2,
  targetEyeTiltR: -0.1,
  targetEyebrowY: 0,
  targetEyebrowTiltL: 0.2,
  targetEyebrowTiltR: -0.1,
  showEyebrows: true,
  leftEyeOpennessBoost: 0.1,
  rightEyeOpennessBoost: -0.05,
};

export const winkingState: ExpressionState = {
  targetMouthCurve: 0.5,
  targetEyeTiltL: 0,
  targetEyeTiltR: 0,
  targetEyebrowY: -0.025,
  targetEyebrowTiltL: 0,
  targetEyebrowTiltR: 0,
  showEyebrows: true,
  leftEyeOpennessBoost: -1.0,
  rightEyeOpennessBoost: 0.1,
};
