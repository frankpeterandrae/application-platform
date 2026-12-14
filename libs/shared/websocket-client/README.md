# WebSocket client

Supply a socket factory, retry policy and state/message callbacks. Call start() to connect and stop() to cancel pending work. send() returns false while offline. No messages are buffered. Enable idleTimeout only for endpoints that send regular traffic.
