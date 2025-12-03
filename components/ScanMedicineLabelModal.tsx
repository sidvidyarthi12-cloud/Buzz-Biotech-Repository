import React, { useState, useRef, useEffect } from 'react';
import Spinner from './Spinner';
import { MedicineCatalogItem, ScanResult, DosageCandidate } from '../types';
import { processScannedInfo } from '../services/medicineCatalog';

export type ScanModalState = 'camera' | 'loading' | 'results';

interface ScanMedicineLabelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyScanResults?: (results: {
    selectedName: MedicineCatalogItem;
    selectedDosage?: DosageCandidate;
    selectedForm?: string;
  }) => void;
  currentDosage?: string;
}

const ScanMedicineLabelModal: React.FC<ScanMedicineLabelModalProps> = ({ isOpen, onClose, onApplyScanResults }) => {
  const [currentState, setCurrentState] = useState<ScanModalState>('camera');
  const [loadingMessage, setLoadingMessage] = useState('Processing...');
  const [scanResults, setScanResults] = useState<ScanResult | null>(null);
  const [selectedName, setSelectedName] = useState<MedicineCatalogItem | null>(null);
  const [selectedDosage, setSelectedDosage] = useState<DosageCandidate | null>(null);
  const [selectedForm, setSelectedForm] = useState<string | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState('');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (isOpen) {
      setCurrentState('camera');
      initializeCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isOpen]);

  const initializeCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setCameraStream(stream);
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      setCameraError('Unable to access camera');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(t => t.stop());
      setCameraStream(null);
    }
  };

  const capturePhoto = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    
    const base64Image = canvas.toDataURL('image/jpeg');
    setCapturedImage(base64Image);
    setCurrentState('loading');
    setScanError(null);
    setLoadingMessage('Processing...');
    
    try {
      // Call the real AI processing function
      const results = await processScannedInfo(base64Image, (msg) => {
        setLoadingMessage(msg);
      });
      
      // Check if we got any results
      if (!results.nameCandidates || results.nameCandidates.length === 0) {
        setScanError('No medicine information found. Please try again with better lighting or a clearer image.');
        setCurrentState('camera');
        setCapturedImage(null);
        return;
      }
      
      setScanResults(results);
      setSelectedName(results.nameCandidates[0]);
      setSelectedDosage(results.dosageCandidates?.[0] || null);
      setCurrentState('results');
    } catch (error) {
      console.error('Scan processing error:', error);
      setScanError('Failed to process image. Please try again.');
      setCurrentState('camera');
      setCapturedImage(null);
    }
  };

  const handleConfirm = () => {
    if (selectedName && onApplyScanResults) {
      onApplyScanResults({ selectedName, selectedDosage: selectedDosage || undefined, selectedForm: selectedForm || undefined });
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[99999] bg-black/90 p-8 sm:p-12" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
      <canvas ref={canvasRef} className="hidden" />
      
      {/* Modal container - centered with padding */}
      <div className="w-full h-full flex items-center justify-center">
        <div 
          className="relative w-full max-w-4xl shadow-2xl rounded-3xl overflow-hidden"
          style={{ maxHeight: '90vh', backgroundColor: '#ffffff' }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close button - Larger and more visible */}
          <button 
            onClick={onClose} 
            className="absolute right-6 top-6 z-[100] px-6 py-3 flex items-center justify-center rounded-xl shadow-xl hover:bg-gray-100 active:scale-95 transition-all font-medium text-base text-gray-900" 
            aria-label="Close modal"
            style={{ backgroundColor: '#ffffff', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)' }}
          >
            Close
          </button>
          
          <div className="p-8 sm:p-12 overflow-y-auto" style={{ maxHeight: '90vh', backgroundColor: '#ffffff' }}>
            <h2 className="text-center text-2xl sm:text-4xl font-semibold mb-6 sm:mb-8 pr-12" style={{ color: '#111827' }}>Scan your medicine bottle</h2>
            
            <div className={`flex flex-col gap-6 sm:gap-8 ${currentState === 'results' ? 'lg:flex-row' : ''}`}>
              <div className={`${currentState === 'results' ? 'lg:w-1/2' : 'w-full'} flex justify-center items-center`}>
                <div className="w-full max-w-md">
                  <div className="relative aspect-[3/4] overflow-hidden shadow-2xl" style={{ borderRadius: '20px', backgroundColor: '#1f2937' }}>
                    <video ref={videoRef} className={`w-full h-full object-cover ${currentState === 'results' ? 'opacity-0' : 'opacity-100'} transition-opacity duration-500`} autoPlay playsInline muted />
                    {capturedImage && <img src={capturedImage} alt="Captured" className={`absolute inset-0 w-full h-full object-cover ${currentState === 'results' ? 'opacity-100' : 'opacity-0'} transition-opacity duration-500`} />}
                    {!cameraStream && !cameraError && (
                      <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: 'rgba(31, 41, 55, 0.95)' }}>
                        <div className="text-white text-center"><Spinner size="lg" /><p className="mt-4 text-sm">Initializing...</p></div>
                      </div>
                    )}
                    {cameraError && (
                      <div className="absolute inset-0 flex items-center justify-center p-6" style={{ backgroundColor: 'rgba(31, 41, 55, 0.95)' }}>
                        <div className="text-white text-center max-w-xs"><p className="text-sm mb-4">{cameraError}</p><button onClick={initializeCamera} className="px-5 py-2 rounded-full text-sm" style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}>Retry</button></div>
                      </div>
                    )}
                    {currentState === 'camera' && cameraStream && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="relative h-2/3 w-4/5 border-4 border-white/50" style={{ borderRadius: '16px', boxShadow: '0 0 0 2000px rgba(0,0,0,0.3)' }}>
                          <div className="absolute -left-1 -top-1 h-6 w-6 border-l-4 border-t-4 border-white" />
                          <div className="absolute -right-1 -top-1 h-6 w-6 border-r-4 border-t-4 border-white" />
                          <div className="absolute -bottom-1 -left-1 h-6 w-6 border-b-4 border-l-4 border-white" />
                          <div className="absolute -bottom-1 -right-1 h-6 w-6 border-b-4 border-r-4 border-white" />
                        </div>
                      </div>
                    )}
                  </div>
                  {currentState === 'camera' && (
                    <>
                      <div className="mt-6 sm:mt-8 flex justify-center relative z-10">
                        <button 
                          onClick={capturePhoto} 
                          disabled={!cameraStream} 
                          className="relative border-4 border-white shadow-2xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center touch-manipulation" 
                          style={{ 
                            width: '80px', 
                            height: '80px', 
                            borderRadius: '50%', 
                            backgroundColor: 'white',
                            boxShadow: '0 8px 16px rgba(0, 0, 0, 0.3)'
                          }}
                          aria-label="Capture photo"
                        >
                          <div className="bg-gradient-to-br from-sky-500 to-teal-500" style={{ width: '68px', height: '68px', borderRadius: '50%' }} />
                        </button>
                      </div>
                      {scanError && (
                        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                          <p className="text-sm text-red-800 text-center">{scanError}</p>
                        </div>
                      )}
                    </>
                  )}
                  {currentState === 'loading' && (
                    <div className="mt-6 flex flex-col items-center gap-3">
                      <Spinner size="lg" />
                      <p className="text-sm font-medium text-gray-700">{loadingMessage}</p>
                    </div>
                  )}
                </div>
              </div>
              
              {currentState === 'results' && (
                <div className="lg:w-1/2">
                  <div className="rounded-2xl bg-gray-50 p-8">
                    <h3 className="text-3xl font-semibold text-gray-900 mb-2">Detected Information</h3>
                    <p className="text-sm text-gray-500 mb-6">Review and confirm</p>
                    
                    <div className="space-y-6">
                      {scanResults?.nameCandidates && scanResults.nameCandidates.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">Medicine Name</p>
                          <div className="space-y-2">
                            {scanResults.nameCandidates.map(c => (
                              <button key={c.id} onClick={() => setSelectedName(c)} className={`w-full px-5 py-3 text-left font-semibold transition-all ${selectedName?.id === c.id ? 'bg-gradient-to-r from-sky-500 to-teal-500 text-white shadow-lg' : 'bg-white text-gray-700 shadow-sm hover:shadow-md'}`} style={{ borderRadius: '12px' }}>{c.name}</button>
                            ))}
                          </div>
                        </div>
                      )}
                      {scanResults?.dosageCandidates && scanResults.dosageCandidates.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">Dosage</p>
                          <div className="space-y-2">
                            {scanResults.dosageCandidates.map(d => (
                              <button key={d.value} onClick={() => setSelectedDosage(d)} className={`w-full px-5 py-3 text-left font-semibold transition-all ${selectedDosage?.value === d.value ? 'bg-gradient-to-r from-sky-500 to-teal-500 text-white shadow-lg' : 'bg-white text-gray-700 shadow-sm hover:shadow-md'}`} style={{ borderRadius: '12px' }}>{d.value}</button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className="mt-8 flex gap-3">
                      <button onClick={() => { setCurrentState('camera'); setCapturedImage(null); initializeCamera(); }} className="flex-1 rounded-full border-2 border-gray-300 bg-white px-6 py-3 font-semibold text-gray-700 hover:border-gray-400">Retake Photo</button>
                      <button onClick={handleConfirm} disabled={!selectedName} className="flex-1 rounded-full bg-gradient-to-r from-sky-500 to-teal-500 px-6 py-3 font-semibold text-white shadow-lg hover:scale-[1.02] disabled:opacity-50">Confirm</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScanMedicineLabelModal;
