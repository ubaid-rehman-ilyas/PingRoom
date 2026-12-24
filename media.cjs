const photos = {
  "public/0.jpg": "https://randomuser.me/api/portraits/men/32.jpg",
  "public/1.jpg": "https://randomuser.me/api/portraits/women/44.jpg",
  "public/2.jpg": "https://randomuser.me/api/portraits/men/52.jpg",
  "public/3.jpg": "https://randomuser.me/api/portraits/women/68.jpg",
  "public/4.jpg": "https://randomuser.me/api/portraits/men/75.jpg",
  "public/5.jpg": "https://randomuser.me/api/portraits/women/47.jpg",
  "public/6.jpg": "https://randomuser.me/api/portraits/men/11.jpg",
  "public/m0.jpg": "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=800&q=82",
  "public/m1.jpg": "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=82",
  "public/m2.jpg": "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&q=82"
};
const fs = require('node:fs/promises');

async function download([path, url]) {
  try {
    await fs.access(path);
    return;
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  const response = await fetch(url);
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
    throw new Error('Image unavailable: ' + url);
  }
  await fs.writeFile(path, Buffer.from(await response.arrayBuffer()));
}

(async () => {
  await fs.mkdir('public', { recursive: true });
  for (const entry of Object.entries(photos)) await download(entry);
})().catch(err => { console.error(err.message); process.exitCode = 1; });
