import React, { useEffect, useState } from 'react';
import { getExerciseGif } from '@/services/exerciseMedia';

export function ExerciseGif({ name, fallbackUrl }) {
  const [exdbUrl, setExdbUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState('exdb'); // 'exdb' -> 'fallback' -> 'unavailable'

  useEffect(() => {
    let active = true;
    setLoading(true);
    setStage('exdb');

    getExerciseGif(name).then((url) => {
      if (!active) return;
      if (url) {
        setExdbUrl(url);
        setStage('exdb');
      } else if (fallbackUrl) {
        setExdbUrl(null);
        setStage('fallback');
      } else {
        setExdbUrl(null);
        setStage('unavailable');
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [name, fallbackUrl]);

  if (loading) {
    return <div className="w-full h-full animate-pulse bg-slate-800/80" />;
  }

  const currentSrc = stage === 'exdb' ? exdbUrl : stage === 'fallback' ? fallbackUrl : null;

  if (!currentSrc || stage === 'unavailable') {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-900/80 text-slate-400 text-xs font-medium px-2 text-center">
        Demo unavailable
      </div>
    );
  }

  const handleError = () => {
    if (stage === 'exdb' && fallbackUrl) {
      setStage('fallback');
    } else {
      setStage('unavailable');
    }
  };

  return (
    <div className="w-full h-full bg-white flex items-center justify-center">
      <img
        src={currentSrc}
        loading="lazy"
        alt={`${name} form demo`}
        onError={handleError}
        className="w-full h-full max-w-[180px] object-contain"
      />
    </div>
  );
}
