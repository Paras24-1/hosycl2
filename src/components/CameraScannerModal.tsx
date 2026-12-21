'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, Upload, X, AlertCircle } from 'lucide-react';

interface CameraScannerModalProps {
  isOpen: boolean;
  title?: string;
  subtitle?: string;
  onCapture: (dataUrl: string) => void;
  onClose: () => void;
}

export default function CameraScannerModal({
  isOpen,
  title = 'Scan with Camera',
  subtitle = 'Point your tablet camera at the sheet or bill and tap Capture',
  onCapture,
  onClose,
}: CameraScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string>('');
  const [isStarting, setIsStarting] = useState<boolean>(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      setCameraError('');
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      setIsStarting(true);
      setCameraError('');
      stopStream();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Live camera preview is not supported in this browser. Use "Device Camera" below.');
        setIsStarting(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
      } catch (err: any) {
        if (!cancelled) {
          setCameraError(
            err?.name === 'NotAllowedError'
              ? 'Camera permission denied. Allow camera in browser settings or tap "Device Camera" below.'
              : 'Could not start live camera. Tap "Device Camera" below to take a photo directly.'
          );
        }
      } finally {
        if (!cancelled) setIsStarting(false);
      }
    };

    startCamera();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isOpen, facingMode]);

  if (!isOpen) return null;

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const maxDim = 1280;
    let w = video.videoWidth;
    let h = video.videoHeight;
    if (w > maxDim || h > maxDim) {
      if (w > h) {
        h = Math.round((h * maxDim) / w);
        w = maxDim;
      } else {
        w = Math.round((w * maxDim) / h);
        h = maxDim;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    stopStream();
    onCapture(dataUrl);
    onClose();
  };

  const handleFallbackFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 1280;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        const compressed = ctx ? (ctx.drawImage(img, 0, 0, w, h), canvas.toDataURL('image/jpeg', 0.78)) : dataUrl;
        stopStream();
        onCapture(compressed);
        onClose();
      };
      img.onerror = () => {
        stopStream();
        onCapture(dataUrl);
        onClose();
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-[260] flex items-center justify-center p-2 sm:p-4"
      style={{ background: 'rgba(2,6,23,0.88)', backdropFilter: 'blur(6px)' }}
    >
      <div className="w-full max-w-2xl rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl flex flex-col max-h-[94vh]">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
            >
              <Camera className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">{title}</div>
              <div className="text-[11px] text-slate-400">{subtitle}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
              title="Switch Camera"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Flip</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopStream();
                onClose();
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 bg-black flex items-center justify-center min-h-[300px] sm:min-h-[420px] overflow-hidden">
          {cameraError ? (
            <div className="p-6 text-center max-w-md space-y-3">
              <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
              <p className="text-xs font-semibold text-slate-200">{cameraError}</p>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                className="w-full h-full max-h-[65vh] object-contain"
              />
              {isStarting && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-bold text-white">
                  Starting camera…
                </div>
              )}
              <div className="pointer-events-none absolute inset-4 sm:inset-8 border-2 border-dashed border-indigo-400/50 rounded-2xl" />
            </>
          )}
        </div>

        <div className="p-3 sm:p-4 border-t border-slate-800 bg-slate-900 flex flex-wrap items-center justify-between gap-2.5">
          <input
            ref={fallbackInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFallbackFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fallbackInputRef.current?.click()}
            className="px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            Device Camera / Photo
          </button>

          {!cameraError && (
            <button
              type="button"
              onClick={handleCaptureFrame}
              disabled={isStarting}
              className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-white text-sm font-black flex items-center justify-center gap-2 shadow-lg active:scale-95 transition disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
            >
              <Camera className="w-4 h-4" />
              Capture &amp; Scan
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
