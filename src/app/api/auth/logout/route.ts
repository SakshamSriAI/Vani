import { handleLogout } from '@/server/modules/auth/auth.service';

export async function POST(request: Request) {
  return handleLogout(request);
}
