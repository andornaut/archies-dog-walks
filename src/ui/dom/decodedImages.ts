import { getOrInsertComputed } from "@andornaut/game-kit/runtime/maps";
import { createDecodedImageCache } from "@andornaut/game-kit/runtime/web/ui/dom/imageReady";

const imageCaches = new WeakMap<Document, ReturnType<typeof createDecodedImageCache>>();

// Required art and sprite crops share decoded images for the owning document's lifetime.
export function decodeDomImage(doc: Document, url: string): Promise<HTMLImageElement> {
  return getOrInsertComputed(doc, () => createDecodedImageCache(doc), imageCaches)(url);
}
