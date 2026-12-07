import { createDecodedImageCache } from "@andornaut/game-kit/runtime/web/ui/dom/imageReady";

const imageCaches = new WeakMap<Document, ReturnType<typeof createDecodedImageCache>>();

// Required art and sprite crops share decoded images for the owning document's lifetime.
export function decodeDomImage(doc: Document, url: string): Promise<HTMLImageElement> {
  let decode = imageCaches.get(doc);
  if (decode === undefined) {
    decode = createDecodedImageCache(doc);
    imageCaches.set(doc, decode);
  }
  return decode(url);
}
