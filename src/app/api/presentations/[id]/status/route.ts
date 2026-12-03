import { handleGetPresentationStatus } from '@/server/modules/presentations/presentations.handlers';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleGetPresentationStatus(id);
}
