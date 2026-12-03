import {
  handleGetProfile,
  handlePatchProfile,
} from '@/server/modules/profile/profile.service';

export async function GET() {
  return handleGetProfile();
}

export async function PATCH(request: Request) {
  return handlePatchProfile(request);
}
