import React, { useRef, useState, useCallback } from 'react';
import { ICONS } from './constants';
import { auth, db, storage } from './firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc } from 'firebase/firestore';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface VideoRecorderProps {
  wordId: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function VideoRecorder({ wordId, onClose, onSuccess }: VideoRecorderProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedChunks, setRecordedChunks] = useState<BlobPart[]>([]);
  const [hasVideo, setHasVideo] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');

  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 320, height: 240, frameRate: 15 }, 
        audio: true 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true; // Mute local feedback
      }
      setHasVideo(false);
      setRecordedChunks([]);
    } catch (err) {
      console.error(err);
      setError('يرجى السماح بالوصول للكاميرا والميكروفون');
    }
  };

  React.useEffect(() => {
    startCamera();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const handleStartRecording = () => {
    if (!streamRef.current) return;
    setRecordedChunks([]);
    
    let options: MediaRecorderOptions | undefined;
    if (MediaRecorder.isTypeSupported('video/webm')) {
      options = { mimeType: 'video/webm' };
    } else if (MediaRecorder.isTypeSupported('video/mp4')) {
      options = { mimeType: 'video/mp4' };
    }
    
    const mediaRecorder = new MediaRecorder(streamRef.current, options);
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        setRecordedChunks(prev => [...prev, e.data]);
      }
    };
    mediaRecorder.onstop = () => {
      setHasVideo(true);
    };
    
    mediaRecorderRef.current = mediaRecorder;
    mediaRecorder.start();
    setIsRecording(true);

    // Stop recording after 7 seconds
    setTimeout(() => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
        setIsRecording(false);
        if (videoRef.current) {
          videoRef.current.srcObject = null;
          videoRef.current.muted = false; // Unmute for playback
        }
      }
    }, 7000);
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (videoRef.current) {
        videoRef.current.srcObject = null;
        videoRef.current.muted = false; // Unmute for playback
      }
    }
  };

  const handleRetake = () => {
    startCamera();
  };

  const handleUpload = async () => {
    if (recordedChunks.length === 0 || !auth.currentUser) return;
    setIsUploading(true);
    setError('');

    try {
      const mimeType = mediaRecorderRef.current?.mimeType || 'video/mp4';
      const ext = mimeType.includes('webm') ? 'webm' : 'mp4';
      const blob = new Blob(recordedChunks, { type: mimeType });
      const filename = `recordings/${auth.currentUser.uid}/${wordId}_${Date.now()}.${ext}`;
      const storageRef = ref(storage, filename);
      
      await uploadBytes(storageRef, blob);
      const downloadUrl = await getDownloadURL(storageRef);

      try {
        // Save to Firestore progress
        const pathForProgress = `users/${auth.currentUser.uid}/progress`;
        await addDoc(collection(db, pathForProgress), {
          wordId,
          videoUrl: downloadUrl,
          status: 'recorded',
          createdAt: Date.now()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${auth.currentUser.uid}/progress`);
      }

      onSuccess();
    } catch (err: any) {
      console.error(err);
      setError('فشل رفع الفيديو. حاول مرة أخرى.');
    } finally {
      setIsUploading(false);
    }
  };

  // Set recorded video src when available
  React.useEffect(() => {
    if (hasVideo && videoRef.current && recordedChunks.length > 0) {
      const mimeType = mediaRecorderRef.current?.mimeType || 'video/mp4';
      const blob = new Blob(recordedChunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      videoRef.current.src = url;
    }
  }, [hasVideo, recordedChunks]);

  return (
    <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl relative">
        <button onClick={onClose} className="absolute top-4 left-4 z-10 bg-black/20 hover:bg-black/40 text-white w-8 h-8 rounded-full flex items-center justify-center transition-colors">
          ×
        </button>
        
        <div className="aspect-[4/3] bg-black relative">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            controls={hasVideo}
            className={`w-full h-full object-cover ${!hasVideo ? '-scale-x-100' : ''}`}
          />
          
          {isRecording && (
            <div className="absolute top-4 right-4 flex items-center gap-2 bg-red-500/20 text-red-500 px-3 py-1.5 rounded-full backdrop-blur-md">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
              <span className="text-xs font-black">تسجيل...</span>
            </div>
          )}
        </div>

        <div className="p-6 text-center space-y-6">
          <h3 className="text-xl font-black text-slate-800">سجل نطقك للكلمة</h3>
          {error && <div className="text-red-500 text-sm font-bold">{error}</div>}
          
          <div className="flex justify-center gap-4">
            {!hasVideo ? (
              isRecording ? (
                <button onClick={handleStopRecording} className="bg-red-500 hover:bg-red-600 text-white p-4 rounded-full transition-colors shadow-lg shadow-red-500/30">
                  <ICONS.CheckCircle2 size={32} />
                </button>
              ) : (
                <button onClick={handleStartRecording} className="bg-orange-500 hover:bg-orange-600 text-white p-4 rounded-full transition-colors shadow-lg shadow-orange-500/30">
                  <ICONS.Mic size={32} />
                </button>
              )
            ) : (
              <div className="flex w-full gap-4">
                <button 
                  disabled={isUploading}
                  onClick={handleRetake} 
                  className="flex-1 bg-slate-100 text-slate-600 font-bold py-3 rounded-2xl hover:bg-slate-200 transition-colors"
                >
                  إعادة التسجيل
                </button>
                <button 
                  disabled={isUploading}
                  onClick={handleUpload} 
                  className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-2xl hover:bg-blue-700 transition-colors"
                >
                  {isUploading ? 'جاري الرفع...' : 'إرسال للأخصائي'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
