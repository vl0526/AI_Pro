/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/**
 * Copyright 2026 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import cn from 'classnames';

import { memo, ReactNode, useEffect, useRef, useState } from 'react';
import { AudioRecorder } from '../../../lib/audio-recorder';

import { useLiveAPIContext } from '../../../contexts/LiveAPIContext';
import { useAPI, useUI } from '@/lib/state';

export type ControlTrayProps = {
  children?: ReactNode;
};

function ControlTray({ children }: ControlTrayProps) {
  const [audioRecorder] = useState(() => new AudioRecorder());
  const [muted, setMuted] = useState(false);
  const connectButtonRef = useRef<HTMLButtonElement>(null);

  const { showAgentEdit, showUserConfig, setShowUserConfig } = useUI();
  const { apiKey } = useAPI();
  const { client, connected, connect, disconnect } = useLiveAPIContext();

  // Stop the current agent if the user is editing the agent or user config
  useEffect(() => {
    if (showAgentEdit || showUserConfig) {
      if (connected) disconnect();
    }
  }, [showUserConfig, showAgentEdit, connected, disconnect]);

  useEffect(() => {
    if (!connected && connectButtonRef.current) {
      connectButtonRef.current.focus();
    }
  }, [connected]);

  useEffect(() => {
    const onData = (base64: string) => {
      if (!connected) return;
      client.sendRealtimeInput([
        {
          mimeType: 'audio/pcm;rate=16000',
          data: base64,
        },
      ]);
    };
    if (connected && !muted && audioRecorder) {
      audioRecorder.on('data', onData).start().catch((err: any) => {
        console.error('Failed to start audio recording:', err);
        client.emit('error', new ErrorEvent('error', {
          message: `Failed to start audio recording: ${err?.message || err}. Please ensure a microphone is connected, and that microphone permissions are granted.`,
          error: err
        }));
        disconnect();
      });
    } else {
      audioRecorder.stop();
    }
    return () => {
      audioRecorder.off('data', onData);
    };
  }, [connected, client, muted, audioRecorder]);

  // Make sure we have a valid API key before attempting to connect.
  const ensureConnected = async () => {
    if (!apiKey) {
      // No key yet -> open settings so the user can paste it (fixes the error flood).
      setShowUserConfig(true);
      return false;
    }
    if (!connected) {
      try {
        await connect();
      } catch (err) {
        console.error('Failed to connect:', err);
        return false;
      }
    }
    return true;
  };

  // Primary control: the mic button is ALWAYS clickable.
  // First tap connects (and unmutes); after that it toggles the mic.
  const handleMicClick = async () => {
    if (!apiKey) {
      setShowUserConfig(true);
      return;
    }
    if (!connected) {
      setMuted(false);
      await ensureConnected();
      return;
    }
    setMuted(prev => !prev);
  };

  const handleConnectToggle = async () => {
    if (connected) {
      disconnect();
      return;
    }
    await ensureConnected();
  };

  const micActive = connected && !muted;

  return (
    <section className="control-tray">
      {/* Note: the nav is intentionally NOT given the `disabled` class so the mic
          button stays clickable even before connecting. */}
      <nav className="actions-nav">
        <button
          className={cn('action-button mic-button', { muted: !micActive })}
          onClick={handleMicClick}
          title={
            !connected
              ? 'Bấm để bắt đầu nói'
              : muted
                ? 'Bấm để bật mic'
                : 'Bấm để tắt mic'
          }
        >
          {micActive ? (
            <span className="material-symbols-outlined filled">mic</span>
          ) : (
            <span className="material-symbols-outlined filled">mic_off</span>
          )}
        </button>
        {children}
      </nav>

      <div className={cn('connection-container', { connected })}>
        <div className="connection-button-container">
          <button
            ref={connectButtonRef}
            className={cn('action-button connect-toggle', { connected })}
            onClick={handleConnectToggle}
          >
            <span className="material-symbols-outlined filled">
              {connected ? 'pause' : 'play_arrow'}
            </span>
          </button>
        </div>
        <span className="text-indicator">Streaming</span>
      </div>
    </section>
  );
}

export default memo(ControlTray);
