import { nip19 } from 'nostr-tools';
import { useParams, Navigate } from 'react-router-dom';
import NotFound from './NotFound';
import Thread from './Thread';

export function NIP19Page() {
  const { nip19: identifier } = useParams<{ nip19: string }>();

  if (!identifier) {
    return <NotFound />;
  }

  let decoded;
  try {
    decoded = nip19.decode(identifier);
  } catch {
    return <NotFound />;
  }

  const { type, data } = decoded;

  switch (type) {
    case 'npub':
    case 'nprofile':
      // Redirect to profile page with hex pubkey
      const pubkey = type === 'npub' ? data : data.pubkey;
      return <Navigate to={`/p/${pubkey}`} replace />;

    case 'note':
      // Redirect to thread page with hex event ID
      return <Navigate to={`/thread/${data}`} replace />;

    case 'nevent':
      // Redirect to thread page with hex event ID from nevent
      return <Navigate to={`/thread/${data.id}`} replace />;

    case 'naddr':
      // For addressable events, show in thread view
      // Note: Thread component should handle naddr if needed
      return <Thread />;

    default:
      return <NotFound />;
  }
}