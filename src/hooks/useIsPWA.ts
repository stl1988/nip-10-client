import { useEffect, useState } from 'react';

export function useIsPWA() {
  const [isPWA, setIsPWA] = useState(false);

  useEffect(() => {
    // Check if running in standalone mode
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    
    // Check if running as iOS PWA
    const isIOSPWA = (window.navigator as any).standalone === true;
    
    setIsPWA(isStandalone || isIOSPWA);
  }, []);

  return isPWA;
}
