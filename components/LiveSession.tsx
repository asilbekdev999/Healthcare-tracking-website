import React, { useEffect, useRef, useState } from 'react';
import { connectToLiveAPI } from '../services/geminiService';
import { Mic, MicOff, Activity, Volume2 } from 'lucide-react';
import { LanguageCode } from '../types';

// Audio helpers
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function createBlob(data: Float32Array) {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// Infer the session type from the service function
type LiveSessionType = Awaited<ReturnType<typeof connectToLiveAPI>>;

interface Props {
  language: LanguageCode;
}

export const LiveSession: React.FC<Props> = ({ language }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const sessionRef = useRef<LiveSessionType | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const inputContextRef = useRef<AudioContext | null>(null);

  const startSession = async () => {
    try {
      // 1. Setup Output Audio
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = audioCtx;
      nextStartTimeRef.current = 0;

      // 2. Setup Input Audio
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      inputContextRef.current = inputCtx;
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const source = inputCtx.createMediaStreamSource(stream);
      const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
      
      scriptProcessor.onaudioprocess = (e) => {
        if (!sessionRef.current) return;
        const inputData = e.inputBuffer.getChannelData(0);
        const pcmBlob = createBlob(inputData);
        sessionRef.current.sendRealtimeInput({ media: pcmBlob });
      };

      source.connect(scriptProcessor);
      scriptProcessor.connect(inputCtx.destination);

      // 3. Connect to Gemini Live
      const sessionPromise = connectToLiveAPI(
        () => {
            setIsConnected(true);
            setIsSpeaking(false);
        },
        async (audioData) => {
            if (audioData && audioContextRef.current && audioContextRef.current.state !== 'closed') {
                setIsSpeaking(true);
                const ctx = audioContextRef.current;
                try {
                    const audioBuffer = await decodeAudioData(
                        decode(audioData),
                        ctx,
                        24000,
                        1
                    );
                    
                    const sourceNode = ctx.createBufferSource();
                    sourceNode.buffer = audioBuffer;
                    sourceNode.connect(ctx.destination);
                    
                    const currentTime = ctx.currentTime;
                    // Ensure we schedule after the current time and after the previous chunk
                    const startTime = Math.max(currentTime, nextStartTimeRef.current);
                    sourceNode.start(startTime);
                    nextStartTimeRef.current = startTime + audioBuffer.duration;

                    sourceNode.onended = () => {
                       if (ctx.state !== 'closed' && ctx.currentTime >= nextStartTimeRef.current) {
                            setIsSpeaking(false);
                       }
                    };
                } catch (e) {
                    console.error("Audio decode error", e);
                }
            }
        },
        () => {
            setIsConnected(false);
            sessionRef.current = null;
        },
        language
      );

      sessionRef.current = await sessionPromise;
      
    } catch (err) {
      console.error("Failed to start live session", err);
      setIsConnected(false);
    }
  };

  const stopSession = () => {
    sessionRef.current?.close();
    
    if (inputContextRef.current && inputContextRef.current.state !== 'closed') {
      try {
        inputContextRef.current.close();
      } catch (e) {
        console.error("Error closing input context", e);
      }
    }
    
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close();
      } catch (e) {
        console.error("Error closing output context", e);
      }
    }
    
    setIsConnected(false);
    setIsSpeaking(false);
  };

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, []);

  // Stop session if language changes to avoid confusion, forcing user to restart with new lang
  useEffect(() => {
    if (isConnected) {
      stopSession();
    }
  }, [language]);

  return (
    <div className="flex flex-col items-center justify-center h-full p-6 text-center">
      <div className={`relative mb-8 transition-all duration-500 ${isConnected ? 'scale-100' : 'scale-90 opacity-50'}`}>
        <div className={`w-40 h-40 rounded-full flex items-center justify-center transition-all duration-300 ${isSpeaking ? 'bg-rose-100 animate-pulse' : 'bg-emerald-50'}`}>
             <div className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 ${isSpeaking ? 'bg-rose-200' : 'bg-emerald-100'}`}>
                {isSpeaking ? <Volume2 size={48} className="text-rose-600" /> : <Activity size={48} className="text-emerald-600" />}
             </div>
        </div>
        {isConnected && <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-rose-500 text-white text-xs px-2 py-1 rounded-full animate-bounce">Live</div>}
      </div>

      <h2 className="text-2xl font-bold text-slate-900 mb-2">
        {isConnected ? (isSpeaking ? "Darmon AI is speaking..." : "Listening...") : "Start Voice Consultation"}
      </h2>
      <p className="text-slate-500 max-w-md mb-8">
        Talk to Darmon AI in real-time about your symptoms or health questions. 
        It will speak in your selected language.
      </p>

      <button
        onClick={isConnected ? stopSession : startSession}
        className={`flex items-center gap-3 px-8 py-4 rounded-full font-bold text-lg shadow-lg transition-all transform hover:scale-105 active:scale-95 ${
          isConnected 
            ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-200' 
            : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200'
        }`}
      >
        {isConnected ? <><MicOff /> End Session</> : <><Mic /> Start Conversation</>}
      </button>
    </div>
  );
};