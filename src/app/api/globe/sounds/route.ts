import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

const ALLOWED_EXTS = new Set(['.mp3', '.ogg', '.wav', '.m4a', '.webm']);

export async function GET() {
  const soundsDir = path.join(process.cwd(), 'public', 'globe', 'sounds');
  let chime: string | null = null;
  let ambient: string | null = null;

  try {
    if (fs.existsSync(soundsDir)) {
      const files = fs.readdirSync(soundsDir);
      for (const file of files) {
        const ext = path.extname(file).toLowerCase();
        if (!ALLOWED_EXTS.has(ext)) continue;
        const base = path.basename(file, ext).toLowerCase();
        if (!chime && base === 'chime') {
          chime = `/globe/sounds/${encodeURIComponent(file)}`;
        } else if (!ambient && base === 'ambient') {
          ambient = `/globe/sounds/${encodeURIComponent(file)}`;
        }
      }
    }
  } catch {
    // Missing or unreadable optional audio folder: skip silently.
  }

  return NextResponse.json(
    { chime, ambient },
    {
      headers: {
        'Cache-Control': 'public, max-age=300',
      },
    }
  );
}
