import { NextRequest, NextResponse } from 'next/server';
import {
  S3Client,
  GetObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const ALLOWED_KEY_PATTERN = /^(videos|models)\/[a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)*\.(mp4|glb|gltf)$/;

let cachedClient: S3Client | null = null;

function getS3Client(): S3Client {
  if (!cachedClient) {
    cachedClient = new S3Client({
      region: process.env.AWS_REGION || process.env.S3_REGION || 'us-east-1',
      endpoint: process.env.AWS_ENDPOINT_URL_S3 || process.env.S3_ENDPOINT,
      forcePathStyle: true,
    });
  }
  return cachedClient;
}

function resolveMediaKey(segments: string[]): string | null {
  if (!segments.length || segments.some((s) => s === '.' || s === '..' || s.includes('\\'))) {
    return null;
  }
  const key = segments.join('/');
  return ALLOWED_KEY_PATTERN.test(key) ? key : null;
}

async function handleSignedRedirect(
  method: 'GET' | 'HEAD',
  ctx: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path } = await ctx.params;
  const key = resolveMediaKey(path);
  if (!key) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const bucket =
    process.env.BUCKET_NAME ||
    process.env.S3_BUCKET ||
    process.env.AWS_S3_BUCKET ||
    process.env.STORAGE_BUCKET;

  if (!bucket) {
    return NextResponse.json({ error: 'Media storage is not configured' }, { status: 503 });
  }

  const client = getS3Client();
  const cmd =
    method === 'HEAD'
      ? new HeadObjectCommand({ Bucket: bucket, Key: key })
      : new GetObjectCommand({ Bucket: bucket, Key: key });

  const signedUrl = await getSignedUrl(client, cmd, { expiresIn: 900 });
  const res = NextResponse.redirect(signedUrl, 307);
  res.headers.set('Cache-Control', 'public, max-age=600');
  return res;
}

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> }
) {
  return handleSignedRedirect('GET', ctx);
}

export async function HEAD(
  _req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> }
) {
  return handleSignedRedirect('HEAD', ctx);
}
