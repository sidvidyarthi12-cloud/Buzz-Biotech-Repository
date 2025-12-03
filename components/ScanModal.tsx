import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
// Render a full-screen scan overlay instead of the smaller Modal
import Button from './Button';
import Spinner from './Spinner';
import { MedicineCatalogItem, ScanResult, DosageCandidate } from '../types';
import { processScannedInfo } from '../services/medicineCatalog';
import { cleanMedicineName } from '../utils';
import { MEDICINE_FORMS } from '../constants';

const cleanDosageString = (dosage: string): string => {
  if (!dosage) return '';
  let cleaned = dosage;
  const formsAndVariants = [...MEDICINE_FORMS, 'ER', 'XR', 'SR', 'tablets', 'capsules'];
  formsAndVariants.forEach(form => {
    const regex = new RegExp(`\\s*\\b${form}\\b`, 'i');
    cleaned = cleaned.replace(regex, '');
  });
  return cleaned.replace(/[,\s-]+$/, '').trim();
};

interface ScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanComplete: (result: { name: MedicineCatalogItem, dosage: string, form?: string }) => void;
  initialDosage?: string;
}

const ScanModal: React.FC<ScanModalProps> = ({ isOpen, onClose, onScanComplete, initialDosage }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [step, setStep] = useState<'camera' | 'results'>('camera');
  const [isScanning, setIsScanning] = useState(false);
  const [progressMessage, setProgressMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [selectedName, setSelectedName] = useState<MedicineCatalogItem | null>(null);
  const [selectedDosage, setSelectedDosage] = useState('');
  const [selectedForm, setSelectedForm] = useState<string | undefined>('');
  const [confirmReplacement, setConfirmReplacement] = useState<string | null>(null);

  const resetState = () => {
    setIsScanning(false);
    setProgressMessage('');
    setError(null);
    setScanResult(null);
    setSelectedName(null);
    setSelectedDosage('');
    setSelectedForm('');
    setConfirmReplacement(null);
  };

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);
  
  const startCamera = useCallback(async () => {
    if (streamRef.current || !videoRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setError(null);
      }
    } catch (err) {
      console.error("Camera access error:", err);
      let message = "Could not access camera. Please check permissions.";
      if (err instanceof Error) {
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            message = "Camera access denied. Please check your browser's site permissions.";
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
            message = "No camera found on this device.";
        }
      }
      setError(message);
      stopCamera();
    }
  }, [stopCamera]);

  useEffect(() => {
    if (isOpen) {
      resetState();
      startCamera();
    } else {
      stopCamera();
    }
  }, [isOpen, startCamera, stopCamera]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && isOpen) {
        stopCamera();
      } else if (!document.hidden && isOpen) {
        startCamera();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isOpen, startCamera, stopCamera]);
  
  const uniqueFormHints = useMemo(() => {
    if (!scanResult?.dosageCandidates) return [];
    const forms = scanResult.dosageCandidates
        .map(d => d.form_hint)
        .filter((f): f is NonNullable<typeof f> => !!f && f.trim().length > 0);
    return [...new Set(forms.map(f => f.charAt(0).toUpperCase() + f.slice(1)))];
  }, [scanResult]);

  const processedDosageCandidates = useMemo(() => {
    if (!scanResult?.dosageCandidates) return [];
    const uniqueCleanedValues = new Map<string, DosageCandidate>();
    
    for (const cand of scanResult.dosageCandidates) {
        const cleanedValue = cleanDosageString(cand.value);
        if (cleanedValue && !uniqueCleanedValues.has(cleanedValue)) {
            uniqueCleanedValues.set(cleanedValue, cand);
        }
    }

    return Array.from(uniqueCleanedValues.entries()).map(([cleanedValue, originalCandidate]) => ({
        cleanedValue,
        originalCandidate
    }));
  }, [scanResult]);

  useEffect(() => {
    if (scanResult) {
      const topName = scanResult.nameCandidates.length > 0 ? scanResult.nameCandidates[0] : null;
      const topDosage = scanResult.dosageCandidates.length > 0 ? scanResult.dosageCandidates[0] : null;
      
      setSelectedName(topName);
      
      if (topDosage) {
          const cleanedTopDosageValue = cleanDosageString(topDosage.value);
          const currentDosage = initialDosage?.trim() || '';
          if (currentDosage && currentDosage !== cleanedTopDosageValue.trim() && topDosage.confidence >= 0.85) {
              setConfirmReplacement(cleanedTopDosageValue);
          } else {
              setSelectedDosage(cleanedTopDosageValue);
          }
          const topForm = topDosage.form_hint;
          if(topForm) {
            setSelectedForm(topForm.charAt(0).toUpperCase() + topForm.slice(1));
          }
      } else {
          setSelectedDosage(initialDosage || '');
      }
    }
  }, [scanResult, initialDosage]);


  const handleCapture = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setIsScanning(true);
    setError(null);
    setProgressMessage('Capturing image...');

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) {
        setError('Could not process image.');
        setIsScanning(false);
        return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const base64Image = canvas.toDataURL('image/jpeg', 0.9).split(',')[1];

    stopCamera();

    try {
      const foundItems = await processScannedInfo(base64Image, setProgressMessage);
      console.log('Scan results:', foundItems);
      
      if (foundItems.nameCandidates.length > 0 || foundItems.dosageCandidates.length > 0) {
        setScanResult(foundItems);
        setStep('results');
        if (foundItems.nameCandidates.length === 0) {
            setError('Could not identify a medicine name. Please select one or try again.');
        }
      } else {
        console.error('No candidates found in scan result');
        setError('No medicine information found. Please try again with better lighting or a clearer image.');
        setStep('results');
        setScanResult({ nameCandidates: [], dosageCandidates: [] });
      }
    } catch (err) {
      console.error('Scan processing failed:', err);
      setError('An error occurred during analysis. Please try a clearer picture or check your connection.');
      setStep('results');
      setScanResult({ nameCandidates: [], dosageCandidates: [] });
    } finally {
      setIsScanning(false);
      setProgressMessage('');
    }
  };
  
  const handleApply = () => {
    if (!selectedName) {
        setError("Please select a medicine name to apply.");
        return;
    };
    
    onScanComplete({
      name: selectedName,
      dosage: selectedDosage.trim(),
      form: selectedForm,
    });
  };
  
  const handleScanAgain = () => {
      resetState();
      startCamera();
  }

  const handleReplacementConfirm = (useScanned: boolean) => {
      if(useScanned) {
          setSelectedDosage(confirmReplacement || '');
      } else {
          setSelectedDosage(initialDosage || '');
      }
      setConfirmReplacement(null);
  }

  const renderContent = () => {
      if (error && !scanResult) {
          return (
            <div className="text-center w-full">
                <p className="text-red-500 mb-4">{error}</p>
                <Button variant="ghost" className="w-full" onClick={handleScanAgain}>Try Again</Button>
            </div>
          );
      }
      if (isScanning) {
          return (
              <div className="text-center">
                  <Spinner />
                  <p className="mt-4">{progressMessage || 'Analyzing...'}</p>
              </div>
          );
      }
      if (confirmReplacement) {
          return (
            <div className="text-center w-full space-y-4">
                <p>Replace current dosage "<span className="font-semibold">{initialDosage}</span>" with scanned dosage "<span className="font-semibold">{confirmReplacement}</span>"?</p>
                <div className="flex justify-center gap-4">
                    <Button variant="ghost" onClick={() => handleReplacementConfirm(false)}>Keep Current</Button>
                    <Button onClick={() => handleReplacementConfirm(true)}>Use Scanned</Button>
                </div>
            </div>
          );
      }
      if (scanResult) {
          return (
              <div className="w-full space-y-6">
                  {error && <p className="text-center text-yellow-600 dark:text-yellow-400 text-sm bg-yellow-50 dark:bg-yellow-900/20 p-2 rounded-md">{error}</p>}
                  
                  {scanResult.nameCandidates.length > 0 && (
                    <div>
                        <h4 className="font-semibold mb-2 text-center text-lg">1. Select Name</h4>
                        <div className="space-y-2">
                            {scanResult.nameCandidates.map(item => (
                                <Button 
                                  key={item.id} 
                                  variant={selectedName?.id === item.id ? 'primary' : 'ghost'}
                                  className="w-full justify-start text-left h-auto py-2"
                                  onClick={() => setSelectedName(item)}>
                                    {cleanMedicineName(item.name)}
                                </Button>
                            ))}
                        </div>
                    </div>
                  )}

                  <div>
                      <h4 className="font-semibold mb-3 text-center text-lg">2. Confirm Dosage</h4>
                      {processedDosageCandidates.length > 0 ? (
                          <div className="space-y-2">
                              {processedDosageCandidates.map(({ cleanedValue, originalCandidate }) => (
                                  <Button
                                      key={originalCandidate.value}
                                      type="button"
                                      variant={selectedDosage === cleanedValue ? 'primary' : 'ghost'}
                                      className="w-full justify-start text-left h-auto py-2"
                                      onClick={() => {
                                          setSelectedDosage(cleanedValue);
                                          if (originalCandidate.form_hint) {
                                              const form = originalCandidate.form_hint;
                                              setSelectedForm(form.charAt(0).toUpperCase() + form.slice(1));
                                          }
                                      }}
                                  >
                                      {cleanedValue}
                                  </Button>
                              ))}
                          </div>
                       ) : (
                          <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-md">
                            <p className="text-sm text-gray-500 dark:text-gray-400">Couldn't read dosage clearly.</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Please confirm after applying.</p>
                          </div>
                       )}
                  </div>
                  
                  {uniqueFormHints.length > 0 && (
                     <div>
                        <h4 className="font-semibold mb-3 text-center text-lg">3. Select Form</h4>
                         <div className="space-y-2">
                            {uniqueFormHints.map(form => (
                                <Button
                                    key={form}
                                    type="button"
                                    variant={selectedForm === form ? 'primary' : 'ghost'}
                                    className="w-full justify-start text-left h-auto py-2"
                                    onClick={() => setSelectedForm(form)}
                                >
                                    {form}
                                </Button>
                            ))}
                        </div>
                     </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2 pt-4">
                      <Button variant="ghost" className="w-full" onClick={handleScanAgain}>Scan Again</Button>
                      <Button className="w-full" onClick={handleApply} disabled={!selectedName}>Apply Scan Results</Button>
                  </div>
              </div>
          );
      }
      return (
          <div className="relative">
              <video ref={videoRef} autoPlay playsInline className="w-full rounded-2xl bg-black" />
              <div className="absolute inset-0 flex items-center justify-center p-4 pointer-events-none">
                  <div className="w-full max-w-[260px] aspect-[1.6] rounded-2xl border-2 border-dashed border-white/80" />
              </div>
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
                <button onClick={handleCapture} disabled={isScanning} className="h-28 w-28 bg-transparent rounded-full flex items-center justify-center focus:outline-none">
                  <span className="block h-28 w-28 rounded-full bg-white/95 shadow-xl flex items-center justify-center">
                    <span className="block h-16 w-16 rounded-full bg-white border-4 border-white/80"></span>
                  </span>
                </button>
              </div>
          </div>
      );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
      <div className="relative w-full h-full max-w-5xl flex flex-col">
        <div className="absolute top-0 right-0 z-50">
          <button 
            onClick={onClose} 
            className="px-6 py-3 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-xl shadow-lg font-medium text-base hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            Close
          </button>
        </div>
        <div className="w-full h-full bg-white dark:bg-gray-900 rounded-2xl overflow-hidden flex items-center justify-center mt-16 p-6 shadow-2xl">
          {scanResult ? (
          <div className="w-full space-y-6 p-4 overflow-auto h-full">
            {error && (
              <p className="text-center text-yellow-600 dark:text-yellow-400 text-sm bg-yellow-50 dark:bg-yellow-900/20 p-2 rounded-md">
                {error}
              </p>
            )}
            
            {scanResult.nameCandidates.length > 0 && (
              <div>
                <h4 className="font-semibold mb-4 text-center text-lg">Select Medicine Name</h4>
                <div className="space-y-2 max-h-[200px] overflow-y-auto">
                  {scanResult.nameCandidates.map(item => (
                    <button 
                      key={item.id}
                      className={`
                        w-full px-4 py-3 text-left rounded-xl transition-all
                        ${selectedName?.id === item.id 
                          ? 'bg-primary text-white font-medium shadow-md' 
                          : 'bg-surface-2 dark:bg-gray-700 text-text-primary dark:text-gray-200 hover:bg-surface-2/80'
                        }
                      `}
                      onClick={() => setSelectedName(item)}
                    >
                      {cleanMedicineName(item.name)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {processedDosageCandidates.length > 0 && (
              <div>
                <h4 className="font-semibold mb-4 text-center text-lg">Select Dosage</h4>
                <div className="space-y-2">
                  {processedDosageCandidates.map(({ cleanedValue, originalCandidate }) => (
                    <button
                      key={originalCandidate.value}
                      className={`
                        w-full px-4 py-3 text-left rounded-xl transition-all
                        ${selectedDosage === cleanedValue 
                          ? 'bg-primary text-white font-medium shadow-md' 
                          : 'bg-surface-2 dark:bg-gray-700 text-text-primary dark:text-gray-200 hover:bg-surface-2/80'
                        }
                      `}
                      onClick={() => {
                        setSelectedDosage(cleanedValue);
                        if (originalCandidate.form_hint) {
                          const form = originalCandidate.form_hint;
                          setSelectedForm(form.charAt(0).toUpperCase() + form.slice(1));
                        }
                      }}
                    >
                      {cleanedValue}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-6">
              <Button 
                variant="ghost" 
                className="flex-1 py-2.5" 
                onClick={handleScanAgain}
              >
                Scan Again
              </Button>
              <Button 
                className="flex-1 py-2.5" 
                onClick={handleApply} 
                disabled={!selectedName}
              >
                Use Selected
              </Button>
            </div>
          </div>
        ) : (
          <div className="relative w-full h-full flex flex-col items-center justify-center p-4">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="w-full max-w-3xl h-auto max-h-[70vh] object-cover rounded-2xl bg-black shadow-xl"
            />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-full max-w-[420px] aspect-[1.6] rounded-2xl border-4 border-dashed border-white/90 shadow-lg">
                <div className="absolute inset-0 flex items-center justify-center">
                  <p className="text-white text-base font-medium text-center px-6 bg-black/60 py-3 rounded-xl backdrop-blur-sm">
                    Position label in frame
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-8">
              <button 
                onClick={handleCapture} 
                disabled={isScanning} 
                className="
                  h-20 w-20 rounded-full bg-white shadow-2xl 
                  flex items-center justify-center transform 
                  transition-all duration-200 
                  hover:scale-110 active:scale-95 focus:outline-none
                  disabled:opacity-50 disabled:cursor-not-allowed
                "
              >
                <div className="h-14 w-14 rounded-full border-4 border-primary" />
              </button>
            </div>
          </div>
        )}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
        </div>
      </div>
    </div>
  );
};

export default ScanModal;