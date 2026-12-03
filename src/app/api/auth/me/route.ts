import { handleGetMe } from '@/server/modules/auth/auth.service';

export async function GET() {
  return handleGetMe();
}
