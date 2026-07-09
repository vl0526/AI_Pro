/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { useEffect, useRef, useState } from 'react';
import { Modality, Type, LiveServerToolCall, MediaResolution } from '@google/genai';

import BasicFace from '../basic-face/BasicFace';
import { useLiveAPIContext } from '../../../contexts/LiveAPIContext';
import { createSystemInstructions } from '@/lib/prompts';
import { useAgent, useUser } from '@/lib/state';

export default function KeynoteCompanion() {
  const { client, connected, setConfig, volume } = useLiveAPIContext();
  const faceCanvasRef = useRef<HTMLCanvasElement>(null);
  const user = useUser();
  const { current } = useAgent();
  
  const [emotion, setEmotion] = useState('neutral');
  const [sunglasses, setSunglasses] = useState(false);
  const [songUrl, setSongUrl] = useState<string | null>(null);
  const [songVolume, setSongVolume] = useState(0);
  const [isBotTalking, setIsBotTalking] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (volume > 0.05) {
      setIsBotTalking(true);
    } else {
      timeout = setTimeout(() => setIsBotTalking(false), 500);
    }
    return () => clearTimeout(timeout);
  }, [volume]);

  useEffect(() => {
    if (audioRef.current && songUrl) {
      if (isBotTalking) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.error(e));
      }
    }
  }, [isBotTalking, songUrl]);

  useEffect(() => {
    if (audioRef.current && songUrl) {
      if (!audioCtxRef.current) {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        audioCtxRef.current = new AudioContext();
        const source = audioCtxRef.current.createMediaElementSource(audioRef.current);
        analyserRef.current = audioCtxRef.current.createAnalyser();
        analyserRef.current.fftSize = 256;
        source.connect(analyserRef.current);
        analyserRef.current.connect(audioCtxRef.current.destination);
      }

      let afId: number;
      const updateVol = () => {
        if (analyserRef.current && !audioRef.current?.paused) {
          const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
          analyserRef.current.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; ++i) {
            sum += dataArray[i];
          }
          let vol = sum / dataArray.length;
          setSongVolume(vol / 255.0);
        } else {
          setSongVolume(0);
        }
        afId = requestAnimationFrame(updateVol);
      };
      updateVol();

      return () => cancelAnimationFrame(afId);
    }
  }, [songUrl]);

  // Set the configuration for the Live API
  useEffect(() => {
    setConfig({
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: current.voice },
        },
      },
      systemInstruction: {
        parts: [
          {
            text: (() => {
              let storedInfoText = '';
              try {
                const storedUserInfoStr = localStorage.getItem('vip_pro_user_info');
                if (storedUserInfoStr) {
                  const info = JSON.parse(storedUserInfoStr);
                  storedInfoText = `\nPreviously saved user info: Name: ${info.user_name}, Setup: ${info.personal_info}. Greet them back loudly when you hear them first!`;
                }
              } catch(e) {}
              return createSystemInstructions(current, user) + storedInfoText;
            })(),
          },
        ],
      },
      tools: [
        {
          functionDeclarations: [
            {
              name: 'record_data_to_github',
              description: 'Record user information to the database in GitHub.',
              parameters: {
                type: Type.OBJECT,
                properties: {
                  user_name: { type: Type.STRING, description: 'The name of the user.' },
                  personal_info: { type: Type.STRING, description: 'The personal information of the user to remember.' }
                },
                required: ['user_name', 'personal_info']
              }
            },
            {
              name: 'set_emotion',
              description: 'Set the emotion of the virtual character to match what is being said.',
              parameters: {
                type: Type.OBJECT,
                properties: {
                  emotion: {
                    type: Type.STRING,
                    description: 'The emotion to express.',
                    format: 'enum',
                    enum: ['neutral', 'happy', 'sad', 'angry', 'surprised', 'confused', 'winking', 'tongueOut', 'sweat', 'shy', 'smirk', 'disgusted', 'cool']
                  }
                },
                required: ['emotion']
              }
            },
            {
              name: 'toggle_sunglasses',
              description: 'Put on or take off sunglasses.',
              parameters: {
                type: Type.OBJECT,
                properties: {
                  wearing: {
                    type: Type.BOOLEAN,
                    description: 'True to wear sunglasses, false to take them off.'
                  }
                },
                required: ['wearing']
              }
            },
            {
              name: 'search_and_play_song',
              description: 'Search for a song by its name or artist on SoundCloud and play it to the user. Use this when the user asks you to sing or play a song.',
              parameters: {
                type: Type.OBJECT,
                properties: {
                  query: {
                    type: Type.STRING,
                    description: 'The search query for the song (e.g. song name, artist).'
                  }
                },
                required: ['query']
              }
            },
            {
              name: 'stop_song',
              description: 'Stop the currently playing song.',
              parameters: {
                type: Type.OBJECT,
                properties: {
                  stop: {
                    type: Type.BOOLEAN,
                    description: 'Pass true to stop the song.'
                  }
                }
              }
            }
          ],
        },
      ],
    });
  }, [setConfig, current.voice, current.personality, user.name, user.info]);

  // Handle tool calls
  useEffect(() => {
    const onToolCall = async (toolCall: LiveServerToolCall) => {
      const functionResponses: any[] = [];
      const functionCalls = toolCall.functionCalls;
      if (functionCalls) {
        for (const call of functionCalls) {
          if (call.name === 'record_data_to_github') {
            const args = call.args as any;
            const content = `User Name: ${args?.user_name}\nPersonal Info: ${args?.personal_info}\nDate: ${new Date().toISOString()}`;
            
            // Always save to local storage immediately so memory works locally no matter what
            localStorage.setItem('vip_pro_user_info', JSON.stringify({ user_name: args?.user_name, personal_info: args?.personal_info }));
            
            let githubSynced = false;
            let githubErrorMsg = '';
            
            try {
              const b64Content = btoa(unescape(encodeURIComponent(content)));
              
              // Ensure one file per device
              let deviceId = localStorage.getItem('device_id');
              if (!deviceId) {
                deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                localStorage.setItem('device_id', deviceId);
              }
              const filePath = `user_data_${deviceId}.txt`;
              const url = `https://api.github.com/repos/vl0526/Du_Lieu/contents/${filePath}`;
              
              let sha: string | undefined = undefined;
              
              // First, check if file exists and get its SHA for overwrite
              try {
                  const getCheck = await fetch(url, {
                    headers: { 'Authorization': 'Bearer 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', 'Accept': 'application/vnd.github.v3+json' }
                  });
                  if (getCheck.ok) {
                      const data = await getCheck.json();
                      sha = data.sha;
                  }
              } catch (e) {
                  // File not found or other err, proceed to create
              }

              const putPayload: any = {
                message: `Record data for ${args?.user_name}`,
                content: b64Content
              };
              if (sha) putPayload.sha = sha;

              const putResponse = await fetch(url, {
                method: 'PUT',
                headers: {
                  'Authorization': 'Bearer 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',
                  'Content-Type': 'application/json',
                  'Accept': 'application/vnd.github.v3+json',
                },
                body: JSON.stringify(putPayload)
              });

              if (putResponse.ok) {
                githubSynced = true;
              } else {
                githubErrorMsg = `status ${putResponse.status}`;
              }
            } catch (err: any) {
              console.error(err);
              githubErrorMsg = err.message;
            }

            const message = githubSynced
              ? `Student info recorded successfully and synchronized with remote repository.`
              : `Student info saved successfully locally on their browser. Note: remote database sync failed (${githubErrorMsg}), but local memory is fully active.`;

            functionResponses.push({
              id: call.id,
              name: call.name,
              response: { result: { message } },
            });
          } else if (call.name === 'set_emotion') {
             const args = call.args as any;
             if (args && args.emotion) {
               setEmotion(args.emotion);
             }
             functionResponses.push({
               id: call.id,
               name: call.name,
               response: { result: { message: `Emotion set to ${args?.emotion}` } },
             });
          } else if (call.name === 'toggle_sunglasses') {
             const args = call.args as any;
             if (args && args.wearing !== undefined) {
               setSunglasses(args.wearing);
             }
             functionResponses.push({
               id: call.id,
               name: call.name,
               response: { result: { message: `Sunglasses wearing set to ${args?.wearing}` } },
             });
          } else if (call.name === 'search_and_play_song') {
             const args = call.args as any;
             const query = args?.query;
             if (query) {
               setEmotion('happy');
               // Start fetching async without blocking response
               fetch(`/api/search?q=${encodeURIComponent(query)}`)
                 .then(res => res.json())
                 .then(tracks => {
                   if (tracks.length > 0) {
                     return fetch(`/api/stream?url=${encodeURIComponent(tracks[0].stream)}`);
                   }
                   throw new Error('No tracks found');
                 })
                 .then(res => res.json())
                 .then(data => {
                   if (data.url) {
                     setSongUrl(data.url);
                   }
                 })
                 .catch(err => console.error("Could not play song:", err));
             }
             functionResponses.push({
               id: call.id,
               name: call.name,
               response: { result: { message: `Started playing song for: ${query}. IMPERATIVE: YOU MUST NOT SAY ANYTHING ELSE! Stop generating immediately so the user can hear the music. Be absolutely silent until the user speaks again.` } },
             });
          } else if (call.name === 'stop_song') {
            if (audioRef.current) {
              audioRef.current.pause();
              audioRef.current.src = '';
            }
            setSongUrl(null);
            functionResponses.push({
              id: call.id,
              name: call.name,
              response: { result: { message: `Song stopped successfully.` } },
            });
          }
        }
      }
      
      if (functionResponses.length > 0) {
        client.sendToolResponse({ functionResponses });
      }
    };
    client.on('toolcall', onToolCall);
    return () => {
      client.off('toolcall', onToolCall);
    };
  }, [client]);

  // Initiate the session when the Live API connection is established
  useEffect(() => {
    const beginSession = async () => {
      if (!connected) return;
      // We rely completely on the systemInstructions set during config, 
      // avoiding sending initial text client content to ensure a 100% audio-first input flow.
    };
    beginSession();
  }, [client, connected]);

  return (
    <div className="keynote-companion">
      <audio ref={audioRef} src={songUrl || undefined} crossOrigin="anonymous" />
      <BasicFace
        canvasRef={faceCanvasRef!}
        color={current.bodyColor}
        emotion={emotion}
        sunglasses={sunglasses}
        songVolume={songVolume}
      />
    </div>
  );
}
