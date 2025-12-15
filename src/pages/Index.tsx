import { useState } from 'react';
import { useSeoMeta } from '@unhead/react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RefreshCw } from 'lucide-react';
import { LoginArea } from '@/components/auth/LoginArea';
import { CreatePostForm } from '@/components/CreatePostForm';
import { Post } from '@/components/Post';
import { usePosts } from '@/hooks/usePosts';
import { useCurrentUserFollows } from '@/hooks/useFollows';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const Index = () => {
  useSeoMeta({
    title: 'NIP-10 Client - Nostr Text Notes and Threads',
    description: 'A comprehensive Nostr client implementing NIP-10 (threads), NIP-25 (reactions), NIP-36 (content warnings), and NIP-41 (editable notes)',
  });

  const { user } = useCurrentUser();
  const { data: follows } = useCurrentUserFollows();
  const [activeTab, setActiveTab] = useState<'global' | 'following'>('global');

  // Global feed
  const { data: globalPosts, isLoading: globalLoading, refetch: refetchGlobal, isRefetching: globalRefetching } = usePosts(50);

  // Following feed (only fetch if user is logged in and has follows)
  const shouldFetchFollowing = user && follows && follows.length > 0;
  const { data: followingPosts, isLoading: followingLoading, refetch: refetchFollowing, isRefetching: followingRefetching } = usePosts(
    50,
    shouldFetchFollowing ? follows : undefined
  );

  const [showReplyForm, setShowReplyForm] = useState<string | null>(null);

  const posts = activeTab === 'global' ? globalPosts : followingPosts;
  const isLoading = activeTab === 'global' ? globalLoading : followingLoading;
  const isRefetching = activeTab === 'global' ? globalRefetching : followingRefetching;
  const refetch = activeTab === 'global' ? refetchGlobal : refetchFollowing;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-xl dark:bg-slate-950/80">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                NIP-10 Client
              </h1>
              <p className="text-sm text-muted-foreground">
                Nostr Text Notes & Threads
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isRefetching}
              >
                <RefreshCw className={`h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`} />
              </Button>
              <LoginArea className="max-w-60" />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Feature Info */}
          <Card className="border-dashed">
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold mb-2">Features</h2>
                  <ul className="space-y-1.5 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 dark:text-purple-400">•</span>
                      <span><strong>NIP-10:</strong> Text notes with thread support (root/reply markers)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 dark:text-purple-400">•</span>
                      <span><strong>NIP-25:</strong> Reactions with +/- and custom emojis (kind 7)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 dark:text-purple-400">•</span>
                      <span><strong>NIP-36:</strong> Content warnings for sensitive content</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 dark:text-purple-400">•</span>
                      <span><strong>NIP-41:</strong> Editable notes with proposals and history (kind 1010)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 dark:text-purple-400">•</span>
                      <span><strong>Anonymous Posting:</strong> Post without login (new keypair per post)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 dark:text-purple-400">•</span>
                      <span><strong>File Uploads:</strong> Upload images via Blossom (NIP-B7) with progress tracking</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 dark:text-purple-400">•</span>
                      <span><strong>Relay Progress:</strong> Real-time relay publishing status</span>
                    </li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Create Post Form */}
          <CreatePostForm onSuccess={() => refetch()} />

          {/* Posts Feed */}
          <div className="space-y-4">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'global' | 'following')}>
              <div className="flex items-center justify-between">
                <TabsList>
                  <TabsTrigger value="global">Global</TabsTrigger>
                  <TabsTrigger value="following" disabled={!user || !follows || follows.length === 0}>
                    Following {follows && follows.length > 0 && `(${follows.length})`}
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="global" className="mt-6 space-y-4">
                {renderFeed()}
              </TabsContent>

              <TabsContent value="following" className="mt-6 space-y-4">
                {renderFeed()}
              </TabsContent>
            </Tabs>
          </div>

          {/* Footer */}
          <div className="text-center text-sm text-muted-foreground pt-8 border-t">
            <p>
              Vibed with{' '}
              <a
                href="https://shakespeare.diy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-purple-600 dark:text-purple-400 hover:underline"
              >
                Shakespeare
              </a>
            </p>
          </div>
        </div>
      </main>
    </div>
  );

  function renderFeed() {
    return (
      <>
        {isLoading ? (
              // Loading skeletons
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
                      <div className="flex gap-2">
                        <Skeleton className="h-8 w-20" />
                        <Skeleton className="h-8 w-20" />
                        <Skeleton className="h-8 w-24" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : posts && posts.length > 0 ? (
              // Posts list
              <div className="space-y-4">
                {posts.map((post) => (
                  <div key={post.id} className="space-y-4">
                    <Post
                      event={post}
                      showReplies={true}
                      onReply={() => setShowReplyForm(showReplyForm === post.id ? null : post.id)}
                    />

                    {/* Reply Form */}
                    {showReplyForm === post.id && (
                      <div className="ml-8 border-l-2 border-purple-200 dark:border-purple-800 pl-4">
                        <CreatePostForm
                          replyTo={{
                            id: post.id,
                            author: post.pubkey,
                          }}
                          onSuccess={() => {
                            setShowReplyForm(null);
                            refetch();
                          }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              // Empty state
              <Card className="border-dashed">
                <CardContent className="py-12 px-8 text-center">
                  <div className="max-w-sm mx-auto space-y-6">
                    <p className="text-muted-foreground">
                      No posts found. Try checking your relay connections or create the first post!
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        );
      }
    };

export default Index;
