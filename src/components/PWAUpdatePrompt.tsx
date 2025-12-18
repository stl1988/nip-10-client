import { RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export function PWAUpdatePrompt() {
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    // Check for service worker updates
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then((registration) => {
        // Check for updates every hour
        const checkForUpdates = () => {
          registration.update();
        };

        const intervalId = setInterval(checkForUpdates, 60 * 60 * 1000);

        // Listen for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                setShowPrompt(true);
              }
            });
          }
        });

        return () => clearInterval(intervalId);
      });
    }
  }, []);

  if (!showPrompt) {
    return null;
  }

  const handleUpdate = () => {
    window.location.reload();
  };

  const handleDismiss = () => {
    setShowPrompt(false);
  };

  return (
    <Card className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50 shadow-lg border-2 border-green-500/20 bg-gradient-to-br from-background to-green-500/5">
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-green-600 dark:text-green-400" />
            <h3 className="font-semibold text-sm">Update Available</h3>
          </div>
          <p className="text-xs text-muted-foreground">
            A new version is available. Reload to update and get the latest features.
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={handleUpdate}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              Update Now
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleDismiss}
            >
              Later
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
