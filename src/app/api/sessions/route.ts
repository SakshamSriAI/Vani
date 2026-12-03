import {
  handleCreateSession,
  handleListSessions,
} from '@/server/modules/sessions/sessions.service';

export async function POST(request: Request) {
  return handleCreateSession(request);
}

export async function GET(request: Request) {
  return handleListSessions(request);
}
