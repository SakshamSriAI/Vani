import { handleStartSession } from '@/server/modules/sessions/sessions.service';

export async function POST(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await context.params;
  return handleStartSession(sessionId);
}
