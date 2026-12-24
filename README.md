# PingRoom

Real-time messaging for direct conversations and groups. Open two tabs, choose **Switch profile** in one of them and send a message to see presence, typing indicators and read receipts update across sessions.

**React · Express · Socket.IO · SQLite · esbuild**

## Features

- Create group conversations, search chats and filter unread messages.
- Share photos, react with emoji and browse shared images in the conversation details.
- Switch between light and dark themes on desktop and mobile.

## Run locally

Use Node.js 24 and npm.

```sh
git clone https://github.com/ubaid-rehman-ilyas/PingRoom.git
cd PingRoom
npm ci
node media.cjs
npm start
```

Open [PingRoom](http://127.0.0.1:4317). The server listens on loopback. Profiles are shared and selectable without passwords. Anyone with access can switch identities, so keep the server local and use non-sensitive data.

## Implementation

[The server](server.js) manages room membership, presence and Socket.IO events. Messages, reactions and uploads persist in `pingroom.sqlite`. [The React client](app.jsx) keeps the selected profile in session storage so tabs can use different identities.

The media script fetches portraits from Random User and landscapes from Unsplash. It preserves existing local images.