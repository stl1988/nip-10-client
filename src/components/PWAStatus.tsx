import { Smartphone, Monitor } from 'lucide-react';

import { useIsPWA } from '@/hooks/useIsPWA';
import { Badge } from '@/components/ui/badge';

export function PWAStatus() {
  const isPWA = useIsPWA();

  if (!isPWA) {
    return null;
  }

  return (
    <Badge variant="outline" className="gap-1.5 text-xs">
      {typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches ? (
        <Smartphone className="h-3 w-3" />
      ) : (
        <Monitor className="h-3 w-3" />
      )}
      <span>PWA</span>
    </Badge>
  );
}
