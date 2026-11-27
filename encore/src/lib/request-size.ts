export const MAX_REQUEST_BYTES = 262144;
export async function exceedsRequestLimit(request: Request, limit = MAX_REQUEST_BYTES) {
  const declared = request.headers.get("content-length");
  if (declared && Number(declared) > limit) return true;
  if (!request.body) return false;
  const reader = request.clone().body?.getReader();
  if (!reader) return false;
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) return false;
      size += chunk.value.byteLength;
      if (size > limit) {
        void reader.cancel();
        return true;
      }
    }
  } finally {
    reader.releaseLock();
  }
}
