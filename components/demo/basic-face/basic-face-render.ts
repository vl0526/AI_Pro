/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import {
  happyState,
  sadState,
  scaredState,
  angryState,
  disgustedState,
  surprisedState,
  normalState,
  coolState,
  confusedState,
  winkingState,
  tongueOutState,
  sweatState,
  shyState,
  smirkState,
} from './expressions';

type BasicFaceProps = {
  ctx: CanvasRenderingContext2D;
  mouthScale: number;
  eyeScale: number;
  color?: string;
  emotion?: string;
  sunglasses?: boolean;
};

// Global animation state for interpolation to ensure smooth transitions
const animState = {
  mouthCurve: 0,
  eyeTiltL: 0,
  eyeTiltR: 0,
  eyebrowY: 0,
  eyebrowTiltL: 0,
  eyebrowTiltR: 0,
  eyebrowAlpha: 0,
  leftEyeBoost: 0.1,
  rightEyeBoost: 0.1,
  sunglassY: -500, // Starts above screen
  tongueY: 0,
  sweatAlpha: 0,
  blushAlpha: 0,
  smirkAmount: 0,
};

function lerp(start: number, end: number, factor: number) {
  return start + (end - start) * factor;
}

const eye = (
  ctx: CanvasRenderingContext2D,
  pos: [number, number],
  radius: number,
  scaleY: number,
  tilt: number
) => {
  ctx.save();
  ctx.translate(pos[0], pos[1]);
  ctx.rotate(tilt);
  ctx.scale(1, Math.max(0, scaleY));
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.restore();
  ctx.fill();
};

const eyebrow = (
  ctx: CanvasRenderingContext2D,
  pos: [number, number],
  width: number,
  tilt: number,
  offsetY: number,
  alpha: number
) => {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(pos[0], pos[1] + offsetY);
  ctx.rotate(tilt);
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-width / 2, 0);
  ctx.lineTo(width / 2, 0);
  ctx.stroke();
  ctx.restore();
};

export function renderBasicFace(props: BasicFaceProps) {
  const {
    ctx,
    eyeScale: eyesOpenness,
    mouthScale: mouthOpenness,
    color,
    emotion = 'neutral',
    sunglasses = false,
  } = props;
  const { width, height } = ctx.canvas;

  // Retrieve target states based on emotion
  let targetState;
  switch (emotion) {
    case 'happy': targetState = happyState; break;
    case 'sad': targetState = sadState; break;
    case 'scared': targetState = scaredState; break;
    case 'angry': targetState = angryState; break;
    case 'disgusted': targetState = disgustedState; break;
    case 'surprised': targetState = surprisedState; break;
    case 'cool': targetState = coolState; break;
    case 'confused': targetState = confusedState; break;
    case 'winking': targetState = winkingState; break;
    case 'tongueOut': targetState = tongueOutState; break;
    case 'sweat': targetState = sweatState; break;
    case 'shy': targetState = shyState; break;
    case 'smirk': targetState = smirkState; break;
    case 'neutral': 
    default: 
      targetState = normalState; 
      break;
  }

  const targetSunglassY = (sunglasses || targetState.forceSunglasses) ? 0 : -height; // 0 means on the face, -height means above
  const targetEyebrowAlpha = targetState.showEyebrows ? 1 : 0;
  const targetTongueY = targetState.showTongue ? 1 : 0;
  const targetSweatAlpha = targetState.showSweat ? 1 : 0;
  const targetBlushAlpha = targetState.showBlush ? 1 : 0;
  const targetSmirkAmount = targetState.isSmirk ? 1 : 0;

  // Smoothly interpolate current state towards target (increased factors for more responsive, smooth animation)
  animState.mouthCurve = lerp(animState.mouthCurve, targetState.targetMouthCurve, 0.25);
  animState.eyeTiltL = lerp(animState.eyeTiltL, targetState.targetEyeTiltL, 0.25);
  animState.eyeTiltR = lerp(animState.eyeTiltR, targetState.targetEyeTiltR, 0.25);
  animState.eyebrowY = lerp(animState.eyebrowY, targetState.targetEyebrowY, 0.25);
  animState.eyebrowTiltL = lerp(animState.eyebrowTiltL, targetState.targetEyebrowTiltL, 0.25);
  animState.eyebrowTiltR = lerp(animState.eyebrowTiltR, targetState.targetEyebrowTiltR, 0.25);
  animState.eyebrowAlpha = lerp(animState.eyebrowAlpha, targetEyebrowAlpha, 0.25);
  animState.leftEyeBoost = lerp(animState.leftEyeBoost, targetState.leftEyeOpennessBoost, 0.25);
  animState.rightEyeBoost = lerp(animState.rightEyeBoost, targetState.rightEyeOpennessBoost, 0.25);
  animState.sunglassY = lerp(animState.sunglassY, targetSunglassY, 0.20);
  animState.tongueY = lerp(animState.tongueY, targetTongueY, 0.3);
  animState.sweatAlpha = lerp(animState.sweatAlpha, targetSweatAlpha, 0.15);
  animState.blushAlpha = lerp(animState.blushAlpha, targetBlushAlpha, 0.15);
  animState.smirkAmount = lerp(animState.smirkAmount, targetSmirkAmount, 0.25);

  // Clear the canvas
  ctx.clearRect(0, 0, width, height);

  // Draw the background circle
  ctx.fillStyle = color || 'white';
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, width / 2 - 20, 0, Math.PI * 2);
  ctx.fill();

  const eyesCenter = [width / 2, height / 2.425];
  const eyesOffset = width / 15;
  const eyeRadius = width / 30;
  const eyesPosition: Array<[number, number]> = [
    [eyesCenter[0] - eyesOffset, eyesCenter[1]],
    [eyesCenter[0] + eyesOffset, eyesCenter[1]],
  ];

  // Draw blush
  if (animState.blushAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = animState.blushAlpha * 0.4;
    ctx.fillStyle = '#ff6b81';
    
    // Left blush
    ctx.beginPath();
    ctx.ellipse(eyesCenter[0] - eyesOffset * 1.5, eyesCenter[1] + height * 0.05, width * 0.04, width * 0.02, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Right blush
    ctx.beginPath();
    ctx.ellipse(eyesCenter[0] + eyesOffset * 1.5, eyesCenter[1] + height * 0.05, width * 0.04, width * 0.02, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw the eyes
  ctx.fillStyle = 'black';
  ctx.strokeStyle = 'black';
  
  const leftEyeOpenness = eyesOpenness + animState.leftEyeBoost;
  const rightEyeOpenness = eyesOpenness + animState.rightEyeBoost;

  eye(ctx, eyesPosition[0], eyeRadius, leftEyeOpenness, animState.eyeTiltL);
  eye(ctx, eyesPosition[1], eyeRadius, rightEyeOpenness, animState.eyeTiltR);

  // Draw eyebrows
  const eyebrowWidth = width * 0.12;
  const eyebrowOffsetY = -height * 0.1;
  eyebrow(ctx, [eyesPosition[0][0], eyesPosition[0][1] + eyebrowOffsetY], eyebrowWidth, animState.eyebrowTiltL, animState.eyebrowY * height, animState.eyebrowAlpha);
  eyebrow(ctx, [eyesPosition[1][0], eyesPosition[1][1] + eyebrowOffsetY], eyebrowWidth, animState.eyebrowTiltR, animState.eyebrowY * height, animState.eyebrowAlpha);

  const mouthCenter = [width / 2, (height / 2.875) * 1.55];

  // Draw the mouth
  ctx.save();
  ctx.translate(mouthCenter[0], mouthCenter[1]);
  
  ctx.beginPath();
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  
  const mouthWidth = width / 8 + (mouthOpenness * width * 0.05);
  const openHeight = (height / 8) * mouthOpenness + 2;
  const curve = animState.mouthCurve * height * 0.05;
  const smirkOffset = animState.smirkAmount * height * 0.03;
  
  if (mouthOpenness > 0.1 && animState.tongueY < 0.5) {
    // Speaking mouth
    ctx.moveTo(-mouthWidth, 0);
    ctx.quadraticCurveTo(0, curve - openHeight, mouthWidth, 0);
    ctx.quadraticCurveTo(0, curve + openHeight, -mouthWidth, 0);
    ctx.fillStyle = 'black';
    ctx.fill();
  } else {
    // Closed mouth or sticking tongue out
    ctx.moveTo(-mouthWidth, -smirkOffset);
    ctx.quadraticCurveTo(0, curve * 2, mouthWidth, smirkOffset * 2);
    ctx.stroke();

    if (animState.tongueY > 0.01) {
      // Draw tongue
      const tongueWidth = mouthWidth * 0.4;
      const tongueLength = height * 0.1 * animState.tongueY;
      
      ctx.save();
      // Clip to make sure tongue only draws below mouth curve if we want, but simple overlay is fine
      ctx.beginPath();
      ctx.fillStyle = '#ff6b81';
      ctx.moveTo(-tongueWidth, 0);
      ctx.quadraticCurveTo(-tongueWidth, tongueLength, 0, tongueLength);
      ctx.quadraticCurveTo(tongueWidth, tongueLength, tongueWidth, 0);
      ctx.fill();
      
      // Tongue line
      ctx.beginPath();
      ctx.strokeStyle = '#d35400';
      ctx.lineWidth = 2;
      ctx.moveTo(0, 0);
      ctx.lineTo(0, tongueLength * 0.6);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();

  // Draw sweat drop
  if (animState.sweatAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = animState.sweatAlpha;
    ctx.fillStyle = '#74b9ff';
    const sweatX = eyesCenter[0] + width * 0.15;
    const sweatY = height * 0.25;
    const sweatSize = width * 0.03;
    
    ctx.beginPath();
    ctx.moveTo(sweatX, sweatY - sweatSize);
    ctx.quadraticCurveTo(sweatX + sweatSize, sweatY + sweatSize * 0.5, sweatX, sweatY + sweatSize);
    ctx.quadraticCurveTo(sweatX - sweatSize, sweatY + sweatSize * 0.5, sweatX, sweatY - sweatSize);
    ctx.fill();
    ctx.restore();
  }

  // Draw sunglasses if they are dropping or on
  if (animState.sunglassY > -height + 10) {
    ctx.save();
    ctx.translate(eyesCenter[0], eyesCenter[1] + animState.sunglassY);
    
    const lensW = width * 0.14;
    const lensH = height * 0.08;
    const bridgeW = width * 0.06;
    
    // Frames
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.roundRect(-eyesOffset - lensW/2, -lensH/2, lensW, lensH, width * 0.02);
    ctx.roundRect(eyesOffset - lensW/2, -lensH/2, lensW, lensH, width * 0.02);
    ctx.fill();
    
    // Bridge
    ctx.beginPath();
    ctx.moveTo(-eyesOffset + lensW/2, -height * 0.01);
    ctx.lineTo(eyesOffset - lensW/2, -height * 0.01);
    ctx.lineWidth = width * 0.01;
    ctx.strokeStyle = '#111';
    ctx.stroke();
    
    // Lenses (Glare)
    const glareOffset = width * 0.03;
    const glareWidth = width * 0.02;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.beginPath();
    ctx.moveTo(-eyesOffset - glareOffset, -lensH/2 + height * 0.01);
    ctx.lineTo(-eyesOffset + glareOffset, lensH/2 - height * 0.01);
    ctx.lineTo(-eyesOffset + glareOffset - glareWidth, lensH/2 - height * 0.01);
    ctx.lineTo(-eyesOffset - glareOffset - glareWidth, -lensH/2 + height * 0.01);
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(eyesOffset - glareOffset, -lensH/2 + height * 0.01);
    ctx.lineTo(eyesOffset + glareOffset, lensH/2 - height * 0.01);
    ctx.lineTo(eyesOffset + glareOffset - glareWidth, lensH/2 - height * 0.01);
    ctx.lineTo(eyesOffset - glareOffset - glareWidth, -lensH/2 + height * 0.01);
    ctx.fill();

    ctx.restore();
  }
}

