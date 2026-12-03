import { handleGetSession } from '@/server/modules/sessions/sessions.service';

export async function GET(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await context.params;
  return handleGetSession(sessionId);
}
