import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Clock, Upload, Radio, Loader2, FileCheck } from "lucide-react";
import type { PublishProgress } from "@/hooks/usePublishWithProgress";

interface PublishProgressDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  progress: PublishProgress;
}

export function PublishProgressDialog({ open, onOpenChange, progress }: PublishProgressDialogProps) {
  const { relays, uploads, isPublishing, isUploading, currentStep } = progress;

  const hasActivity = relays.length > 0 || uploads.length > 0;

  // Calculate overall progress
  const totalSteps = uploads.length + relays.length;
  const completedUploads = uploads.filter(u => u.status === 'success' || u.status === 'error').length;
  const completedRelays = relays.filter(r => r.status === 'success' || r.status === 'error').length;
  const overallProgress = totalSteps > 0
    ? Math.round(((completedUploads + completedRelays) / totalSteps) * 100)
    : 0;

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {(isPublishing || isUploading) ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Radio className="h-5 w-5" />
            )}
            Publishing Progress
          </DialogTitle>
          <DialogDescription>
            Track the status of your post across relays and file uploads
          </DialogDescription>
        </DialogHeader>

        {/* Overall Progress Bar */}
        {(isPublishing || isUploading || hasActivity) && (
          <div className="space-y-2 px-1">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">
                {currentStep || 'Processing...'}
              </span>
              <span className="text-muted-foreground">
                {overallProgress}%
              </span>
            </div>
            <Progress value={overallProgress} className="h-2" />
          </div>
        )}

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
                        {upload.status === 'pending' && (
                          <Badge variant="outline" className="gap-1">
                            <Clock className="h-3 w-3 animate-pulse" />
                            Pending
                          </Badge>
                        )}
                        {upload.status === 'uploading' && (
                          <Badge variant="outline" className="gap-1">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Uploading {upload.progress}%
                          </Badge>
                        )}
                        {upload.status === 'processing' && (
                          <Badge variant="outline" className="gap-1">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Processing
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

                      {/* Progress bar for uploading */}
                      {(upload.status === 'uploading' || upload.status === 'processing') && (
                        <div className="space-y-1">
                          <Progress value={upload.progress} className="h-2" />
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>{upload.message}</span>
                            {upload.fileSize && (
                              <span>{formatFileSize(upload.uploadedSize)} / {formatFileSize(upload.fileSize)}</span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Message for other states */}
                      {upload.message && upload.status !== 'uploading' && upload.status !== 'processing' && (
                        <p className="text-xs text-muted-foreground">{upload.message}</p>
                      )}

                      {/* URL on success */}
                      {upload.url && (
                        <div className="text-xs space-y-1">
                          <div className="flex items-center gap-1 text-green-600">
                            <FileCheck className="h-3 w-3" />
                            <span className="font-medium">File uploaded successfully</span>
                          </div>
                          <a
                            href={upload.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline break-all block"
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
                    <div key={relay.relay} className="space-y-2 p-3 rounded-lg border bg-card">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium truncate flex-1 mr-2">
                          {relay.relay}
                        </span>

                        {relay.status === 'pending' && (
                          <Badge variant="outline" className="gap-1">
                            <Clock className="h-3 w-3 animate-pulse" />
                            Pending
                          </Badge>
                        )}
                        {relay.status === 'connecting' && (
                          <Badge variant="outline" className="gap-1">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Connecting
                          </Badge>
                        )}
                        {relay.status === 'publishing' && (
                          <Badge variant="outline" className="gap-1">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Publishing
                          </Badge>
                        )}
                        {relay.status === 'success' && (
                          <Badge className="gap-1 bg-green-600 hover:bg-green-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Published
                          </Badge>
                        )}
                        {relay.status === 'error' && (
                          <Badge variant="destructive" className="gap-1">
                            <XCircle className="h-3 w-3" />
                            Failed
                          </Badge>
                        )}
                      </div>

                      {/* Show message if available */}
                      {relay.message && (relay.status === 'connecting' || relay.status === 'publishing' || relay.status === 'error') && (
                        <p className="text-xs text-muted-foreground">{relay.message}</p>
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
            {hasActivity && !isPublishing && !isUploading && (
              <div className="pt-4 border-t">
                <div className="flex items-center justify-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <p className="text-sm font-medium">
                    Publishing Complete!
                  </p>
                </div>
                <p className="text-sm text-muted-foreground text-center mt-1">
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
