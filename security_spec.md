# lofi_zone Security Specification

## Data Invariants
1. **Strict Owner Isolation**: Every listener profile (`/users/{userId}`), liked song (`/users/{userId}/likedTracks/{trackId}`), custom playlist (`/users/{userId}/customPlaylists/{playlistId}`), and playlist item (`/users/{userId}/customPlaylists/{playlistId}/items/{itemId}`) is strictly readable and writable only by the verified authenticated owner `request.auth.uid == userId`.
2. **Master Gate Parent Checks**: Subcollections verify `exists(/databases/$(database)/documents/users/$(userId))`, and playlist items verify `exists(/databases/$(database)/documents/users/$(userId)/customPlaylists/$(playlistId))`.
3. **Stream URL & Field Bounds**: Every track `streamUrl` must match `^/api/music/stream/.*`, all timestamps must match `request.time`, and all IDs must match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars).
