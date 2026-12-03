import {
  handleDeletePresentation,
  handleGetPresentationDetail,
} from '@/server/modules/presentations/presentations.handlers';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleGetPresentationDetail(id);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleDeletePresentation(id);
}
