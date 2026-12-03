import { handleRetryPresentationExtraction } from '@/server/modules/presentations/presentations.handlers';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleRetryPresentationExtraction(id, undefined, request);
}
