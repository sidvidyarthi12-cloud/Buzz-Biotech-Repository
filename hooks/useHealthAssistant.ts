import { useState, useCallback } from 'react';
import { functions } from '../firebaseConfig'; // Use the compat export

type Status = 'idle' | 'loading' | 'success' | 'error';

export function useHealthAssistant() {
  const [status, setStatus] = useState<Status>('idle');
  const [response, setResponse] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const askQuestion = useCallback(async (prompt: string) => {
    setStatus('loading');
    setResponse(null);
    setError(null);

    try {
      const getGeminiResponse = functions.httpsCallable('getGeminiResponse');
      
      const result = await getGeminiResponse({ prompt });
      
      const data = result.data as { text: string };

      if (data.text) {
        setResponse(data.text);
        setStatus('success');
      } else {
        throw new Error('Received an empty response from the assistant.');
      }
    } catch (e: any) {
      console.error("Error calling getGeminiResponse function:", e);
      setError(e.message || 'An unknown error occurred.');
      setStatus('error');
    }
  }, []);

  return {
    askQuestion,
    response,
    status,
    error,
  };
}
