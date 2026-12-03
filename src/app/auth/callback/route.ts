import { handleAuthCallback } from '@/server/modules/auth/callback';

export async function GET(request: Request) {
  return handleAuthCallback(request);
}
