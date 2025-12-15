import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSeoMeta } from '@unhead/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft } from 'lucide-react';
import { useThread, getThreadInfo } from '@/hooks/usePosts';
import { Post } from '@/components/Post';
import { CreatePostForm } from '@/components/CreatePostForm';
import { LoginArea } from '@/components/auth/LoginArea';

export default function Thread() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const [showReplyForm, setShowReplyForm] = useState<string | null>(null);
  
  const { data: thread, isLoading, refetch } = useThread(eventId || '');
  
  useSeoMeta({
    title: 'Thread - NIP-10 Client',
    description: 'View conversation thread',
  });

  if (!eventId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <div className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Invalid thread</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-xl dark:bg-slate-950/80">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/')}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div>
                <h1 className="text-xl font-bold">Thread</h1>
              </div>
            </div>
            <LoginArea className="max-w-60" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="pt-6 space-y-3">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : thread ? (
            <div className="space-y-4">
              {/* Root Post */}
              <div className="space-y-4">
                <Post
                  event={thread.root}
                  showReplies={true}
                  onReply={() => setShowReplyForm(showReplyForm === thread.root.id ? null : thread.root.id)}
                />
                
                {showReplyForm === thread.root.id && (
                  <div className="ml-8 border-l-2 border-purple-200 dark:border-purple-800 pl-4">
                    <CreatePostForm
                      replyTo={{
                        id: thread.root.id,
                        author: thread.root.pubkey,
                      }}
                      onSuccess={() => {
                        setShowReplyForm(null);
                        refetch();
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Replies */}
              {thread.replies.length > 0 && (
                <div className="space-y-4">
                  <h2 className="text-lg font-semibold px-4">
                    Replies ({thread.replies.length})
                  </h2>
                  
                  {thread.replies.map((reply) => {
                    const replyInfo = getThreadInfo(reply);
                    const isDirectReply = replyInfo.replyId === thread.root.id || 
                                         (!replyInfo.replyId && replyInfo.rootId === thread.root.id);
                    
                    return (
                      <div 
                        key={reply.id} 
                        className={`space-y-4 ${!isDirectReply ? 'ml-8' : ''}`}
                      >
                        <div className={!isDirectReply ? 'border-l-2 border-purple-200 dark:border-purple-800 pl-4' : ''}>
                          <Post
                            event={reply}
                            showReplies={false}
                            onReply={() => setShowReplyForm(showReplyForm === reply.id ? null : reply.id)}
                          />
                        </div>
                        
                        {showReplyForm === reply.id && (
                          <div className="ml-8 border-l-2 border-purple-200 dark:border-purple-800 pl-4">
                            <CreatePostForm
                              replyTo={{
                                id: reply.id,
                                author: reply.pubkey,
                                rootId: thread.root.id,
                              }}
                              onSuccess={() => {
                                setShowReplyForm(null);
                                refetch();
                              }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">Thread not found</p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
