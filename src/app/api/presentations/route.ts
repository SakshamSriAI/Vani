import {
  handleCreatePresentationUpload,
  handleListPresentations,
} from '@/server/modules/presentations/presentations.handlers';

export async function POST(request: Request) {
  return handleCreatePresentationUpload(request);
}

export async function GET(request: Request) {
  return handleListPresentations(request);
}
