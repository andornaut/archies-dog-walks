import type { FakeElement } from "./fakeDom.ts";

// Counts the inline style writes, a repeated value included, made from now on to root and every
// element under it now. Returns the count since it was last read.
export function countStyleWrites(root: FakeElement): () => number {
  let writes = 0;
  for (const element of [root, ...root.all()]) {
    const style = element.style;
    Object.defineProperty(element, "style", {
      value: new Proxy(style, {
        get: (target, name) =>
          name === "setProperty"
            ? (...args: Parameters<typeof style.setProperty>) => {
                writes += 1;
                target.setProperty(...args);
              }
            : Reflect.get(target, name),
        set(target, name, value) {
          writes += 1;
          return Reflect.set(target, name, value);
        },
      }),
    });
  }
  return () => {
    const count = writes;
    writes = 0;
    return count;
  };
}
