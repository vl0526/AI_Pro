export interface ExpressionState {
  targetMouthCurve: number;
  targetEyeTiltL: number;
  targetEyeTiltR: number;
  targetEyebrowY: number;
  targetEyebrowTiltL: number;
  targetEyebrowTiltR: number;
  showEyebrows: boolean;
  leftEyeOpennessBoost: number;
  rightEyeOpennessBoost: number;
  forceSunglasses?: boolean;
  showTongue?: boolean;
  showSweat?: boolean;
  showBlush?: boolean;
  isSmirk?: boolean;
}
