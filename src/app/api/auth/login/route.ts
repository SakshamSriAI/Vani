import { handleLogin } from '@/server/modules/auth/auth.service';

export async function POST(request: Request) {
  return handleLogin(request);
}
