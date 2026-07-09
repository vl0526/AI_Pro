/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { RefObject, useEffect, useState, useRef } from 'react';

import { renderBasicFace } from './basic-face-render';

import useFace from '../../../hooks/demo/use-face';
import useHover from '../../../hooks/demo/use-hover';
import useTilt from '../../../hooks/demo/use-tilt';
import { useLiveAPIContext } from '../../../contexts/LiveAPIContext';

// Minimum volume level that indicates audio output is occurring
const AUDIO_OUTPUT_DETECTION_THRESHOLD = 0.05;

// Amount of delay between end of audio output and setting talking state to false
const TALKING_STATE_COOLDOWN_MS = 2000;

type BasicFaceProps = {
  /** The canvas element on which to render the face. */
  canvasRef: RefObject<HTMLCanvasElement | null>;
  /** The radius of the face. */
  radius?: number;
  /** The color of the face. */
  color?: string;
  emotion?: string;
  sunglasses?: boolean;
  songVolume?: number;
};

export default function BasicFace({
  canvasRef,
  radius = 250,
  color,
  emotion = 'neutral',
  sunglasses = false,
  songVolume = 0,
}: BasicFaceProps) {
  const timeoutRef = useRef<NodeJS.Timeout>(null);

  // Audio output volume
  const { volume } = useLiveAPIContext();

  // Talking state
  const [isTalking, setIsTalking] = useState(false);

  const [scale, setScale] = useState(0.1);

  // Face state
  const { eyeScale, mouthScale } = useFace();
  const hoverPosition = useHover();
  const tiltAngle = useTilt({
    maxAngle: 5,
    speed: 0.075,
    isActive: isTalking || songVolume > 0.05,
  });

  useEffect(() => {
    function calculateScale() {
      setScale(Math.min(window.innerWidth, window.innerHeight) / 1000);
    }
    window.addEventListener('resize', calculateScale);
    calculateScale();
    return () => window.removeEventListener('resize', calculateScale);
  }, []);

  // Detect whether the agent is talking based on audio output volume
  // Set talking state when volume is detected
  useEffect(() => {
    if (volume > AUDIO_OUTPUT_DETECTION_THRESHOLD || songVolume > AUDIO_OUTPUT_DETECTION_THRESHOLD) {
      setIsTalking(true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      // Enforce a slight delay between end of audio output and setting talking state to false
      timeoutRef.current = setTimeout(
        () => setIsTalking(false),
        TALKING_STATE_COOLDOWN_MS
      );
    }
  }, [volume, songVolume]);

  // Use refs for values that change rapidly to avoid re-triggering the rAF loop
  const songVolumeRef = useRef(songVolume);
  const eyeScaleRef = useRef(eyeScale);
  const mouthScaleRef = useRef(mouthScale);
  const emotionRef = useRef(emotion);
  const sunglassesRef = useRef(sunglasses);

  useEffect(() => {
    songVolumeRef.current = songVolume;
    eyeScaleRef.current = eyeScale;
    mouthScaleRef.current = mouthScale;
    emotionRef.current = emotion;
    sunglassesRef.current = sunglasses;
  }, [songVolume, eyeScale, mouthScale, emotion, sunglasses]);

  // Render the face on the canvas with a continuous loop for smooth interpolation
  useEffect(() => {
    let animationFrameId: number;
    const ctx = canvasRef.current?.getContext('2d')!;

    const animate = () => {
      // We pass the current props into the render function to allow internal animState to continuously interpolate
      renderBasicFace({ 
        ctx, 
        mouthScale: Math.max(mouthScaleRef.current, songVolumeRef.current || 0), 
        eyeScale: eyeScaleRef.current, 
        color, 
        emotion: emotionRef.current, 
        sunglasses: sunglassesRef.current 
      });
      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [canvasRef, color, scale]);

  return (
    <canvas
      className="basic-face"
      ref={canvasRef}
      width={radius * 2 * scale}
      height={radius * 2 * scale}
      style={{
        display: 'block',
        borderRadius: '50%',
        transform: `translateY(${hoverPosition}px) rotate(${tiltAngle}deg)`,
      }}
    />
  );
}
