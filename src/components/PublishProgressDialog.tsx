import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Clock, Upload, Radio } from "lucide-react";
import type { PublishProgress } from "@/hooks/usePublishWithProgress";

interface PublishProgressDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  progress: PublishProgress;
}

export function PublishProgressDialog({ open, onOpenChange, progress }: PublishProgressDialogProps) {
  const { relays, uploads, isPublishing } = progress;
  
  const hasActivity = relays.length > 0 || uploads.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Radio className="h-5 w-5" />
            Publishing Progress
          </DialogTitle>
          <DialogDescription>
            Track the status of your post across relays and file uploads
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh]">
          <div className="space-y-6 pr-4">
            {/* File Uploads Section */}
            {uploads.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  <h3 className="font-semibold text-sm">File Uploads</h3>
                </div>
                
                <div className="space-y-3">
                  {uploads.map((upload) => (
                    <div key={upload.server} className="space-y-2 p-3 rounded-lg border bg-card">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium truncate flex-1 mr-2">
                          {upload.server}
                        </span>
                        {upload.status === 'uploading' && (
                          <Badge variant="outline" className="gap-1">
                            <Clock className="h-3 w-3" />
                            Uploading
                          </Badge>
                        )}
                        {upload.status === 'success' && (
                          <Badge className="gap-1 bg-green-600 hover:bg-green-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Success
                          </Badge>
                        )}
                        {upload.status === 'error' && (
                          <Badge variant="destructive" className="gap-1">
                            <XCircle className="h-3 w-3" />
                            Failed
                          </Badge>
                        )}
                      </div>
                      
                      {upload.progress !== undefined && upload.status === 'uploading' && (
                        <Progress value={upload.progress} className="h-2" />
                      )}
                      
                      {upload.message && (
                        <p className="text-xs text-muted-foreground">{upload.message}</p>
                      )}
                      
                      {upload.url && (
                        <div className="text-xs">
                          <span className="text-muted-foreground">URL: </span>
                          <a 
                            href={upload.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-primary hover:underline break-all"
                          >
                            {upload.url}
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Relay Publishing Section */}
            {relays.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Radio className="h-4 w-4" />
                  <h3 className="font-semibold text-sm">Relay Publishing</h3>
                </div>
                
                <div className="space-y-2">
                  {relays.map((relay) => (
                    <div key={relay.relay} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                      <span className="text-sm font-medium truncate flex-1 mr-2">
                        {relay.relay}
                      </span>
                      
                      {relay.status === 'pending' && (
                        <Badge variant="outline" className="gap-1">
                          <Clock className="h-3 w-3 animate-pulse" />
                          Pending
                        </Badge>
                      )}
                      {relay.status === 'success' && (
                        <Badge className="gap-1 bg-green-600 hover:bg-green-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Published
                        </Badge>
                      )}
                      {relay.status === 'error' && (
                        <div className="flex flex-col items-end gap-1">
                          <Badge variant="destructive" className="gap-1">
                            <XCircle className="h-3 w-3" />
                            Failed
                          </Badge>
                          {relay.message && (
                            <span className="text-xs text-destructive">{relay.message}</span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Empty State */}
            {!hasActivity && (
              <div className="text-center py-8 text-muted-foreground">
                <Radio className="h-12 w-12 mx-auto mb-3 opacity-20" />
                <p>No publishing activity yet</p>
              </div>
            )}

            {/* Error Message */}
            {progress.error && (
              <div className="p-4 rounded-lg border border-destructive bg-destructive/10">
                <p className="text-sm font-medium text-destructive">
                  Error: {progress.error}
                </p>
              </div>
            )}

            {/* Status Summary */}
            {hasActivity && !isPublishing && (
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground text-center">
                  {relays.filter(r => r.status === 'success').length} of {relays.length} relays successful
                  {uploads.length > 0 && ` • ${uploads.filter(u => u.status === 'success').length} of ${uploads.length} uploads successful`}
                </p>
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
