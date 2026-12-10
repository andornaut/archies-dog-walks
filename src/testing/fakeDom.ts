import { createModalInputGate } from "@andornaut/game-kit/runtime/input/modalInput";
import { createModalLayer } from "@andornaut/game-kit/runtime/web/ui/dom/modalLayer";

import { createPressAdmission } from "../pressAdmission.ts";
import type { UiLayer } from "../ui/dom/uiLayer.ts";
import type { DomScale } from "../ui/domScale.ts";

// A fake of the few DOM members the HTML interface's panels use, for tests without a browser.

type Listener = (event: FakeEvent) => void;

export interface FakeEvent {
  buttons?: number;
  cancelBubble?: boolean;
  key?: string;
  type?: string;
  button?: number;
  isPrimary?: boolean;
  relatedTarget?: unknown;
  stopImmediatePropagation?: () => void;
  clientX?: number;
  clientY?: number;
  detail?: number;
  timeStamp?: number;
  code?: string;
  pointerId?: number;
  repeat?: boolean;
  shiftKey?: boolean;
  target?: unknown;
  preventDefault?: () => void;
  stopPropagation?: () => void;
}

export class FakeTarget {
  readonly listeners = new Map<string, Listener[]>();
  // The listeners added for the capture phase, among listeners.
  readonly captures = new Set<Listener>();

  addEventListener(
    type: string,
    listener: Listener,
    options?: boolean | { readonly capture?: boolean },
  ): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
    if (options === true || (typeof options === "object" && options.capture === true)) {
      this.captures.add(listener);
    }
  }

  removeEventListener(type: string, listener: Listener): void {
    this.listeners.set(
      type,
      (this.listeners.get(type) ?? []).filter((each) => each !== listener),
    );
    this.captures.delete(listener);
  }

  fire(type: string, event: FakeEvent = {}): void {
    event.preventDefault ??= () => undefined;
    event.stopImmediatePropagation ??= () => undefined;
    event.stopPropagation ??= () => undefined;
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }
  }
}

// The index of the parenthesis that closes the one at open.
function closingParen(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    depth += text[i] === "(" ? 1 : text[i] === ")" ? -1 : 0;
    if (depth === 0) {
      return i;
    }
  }
  return -1;
}

// A selector list split at its top-level commas, each entry trimmed.
function selectorList(selector: string): string[] {
  const entries: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < selector.length; i++) {
    const char = selector[i];
    depth += char === "(" || char === "[" ? 1 : char === ")" || char === "]" ? -1 : 0;
    if (char === "," && depth === 0) {
      entries.push(selector.slice(start, i).trim());
      start = i + 1;
    }
  }
  return [...entries, selector.slice(start).trim()];
}

// The few DOM members the menu uses.
export class FakeElement extends FakeTarget {
  readonly attributes = new Map<string, string>();
  children: FakeElement[] = [];
  className = "";
  readonly classList = {
    add: (...names: string[]) => {
      this.className = [...new Set([...this.className.split(" ").filter(Boolean), ...names])].join(
        " ",
      );
    },
    contains: (name: string) => this.className.split(" ").includes(name),
    remove: (...names: string[]) => {
      this.className = this.className
        .split(" ")
        .filter((name) => name !== "" && !names.includes(name))
        .join(" ");
    },
    toggle: (name: string, on: boolean) => {
      if (on) {
        this.classList.add(name);
      } else {
        this.classList.remove(name);
      }
    },
  };
  disabled = false;
  inert = false;
  hidden = false;
  id = "";
  namespaceURI: string | null = null;
  parent: FakeElement | undefined;
  readonly style = (() => {
    const priorities = new Map<string, string>();
    const property = (name: string) =>
      name.startsWith("--")
        ? name
        : name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    const values = Object.create(null) as Record<string, string>;
    return Object.assign(values, {
      getPropertyPriority: (name: string) => priorities.get(name) ?? "",
      getPropertyValue: (name: string) => values[property(name)] ?? "",
      removeProperty: (name: string) => {
        const previous = values[property(name)] ?? "";
        delete values[property(name)];
        priorities.delete(name);
        return previous;
      },
      setProperty: (name: string, value: string, priority = "") => {
        values[property(name)] = value;
        priorities.set(name, priority);
      },
    });
  })();
  textContent = "";
  type = "";
  readonly ownerDocument: FakeDocument;
  readonly tagName: string;

  constructor(ownerDocument: FakeDocument, tagName: string) {
    super();
    this.ownerDocument = ownerDocument;
    this.tagName = tagName;
  }

  // Reflects the tabindex attribute as a browser does: its integer while it holds one, else the
  // tag's default, 0 for a button and -1 otherwise.
  get tabIndex(): number {
    const value = Number.parseInt(this.attributes.get("tabindex") ?? "", 10);
    if (Number.isNaN(value)) {
      return this.tagName.toLowerCase() === "button" ? 0 : -1;
    }
    return value;
  }

  set tabIndex(value: number) {
    this.attributes.set("tabindex", String(value));
  }

  // A click on a connected element first reaches the document's capture listeners, as a browser
  // dispatches it, and stops there when one of them stops its propagation.
  override fire(type: string, event: FakeEvent = {}): void {
    if (type === "click" && this.isConnected) {
      const doc = this.ownerDocument;
      const original = event.stopImmediatePropagation;
      let stopped = false;
      event.preventDefault ??= () => undefined;
      event.stopPropagation ??= () => undefined;
      event.target ??= this;
      event.stopImmediatePropagation = () => {
        stopped = true;
        original?.();
      };
      try {
        for (const listener of doc.listeners.get(type) ?? []) {
          if (doc.captures.has(listener) && !stopped) {
            listener(event);
          }
        }
      } finally {
        if (original === undefined) {
          delete event.stopImmediatePropagation;
        } else {
          event.stopImmediatePropagation = original;
        }
      }
      if (stopped) {
        return;
      }
    }
    super.fire(type, event);
  }

  append(...nodes: FakeElement[]): void {
    for (const node of nodes) {
      node.remove();
      node.parent = this;
      this.children.push(node);
    }
  }

  prepend(...nodes: FakeElement[]): void {
    for (const node of nodes) {
      node.remove();
      node.parent = this;
    }
    this.children.unshift(...nodes);
  }

  // Its box as its inline style places it, in px from its container's corner.
  getBoundingClientRect(): { height: number; left: number; top: number; width: number } {
    const px = (value: string | undefined) => Number.parseFloat(value ?? "") || 0;
    return {
      height: px(this.style.height),
      left: px(this.style.left),
      top: px(this.style.top),
      width: px(this.style.width),
    };
  }

  replaceChildren(...nodes: FakeElement[]): void {
    for (const child of [...this.children]) {
      child.remove();
    }
    for (const node of nodes) {
      node.remove();
      this.append(node);
    }
  }

  // The fake holds no text nodes, so its child nodes are its children.
  get childNodes(): readonly FakeElement[] {
    return this.children;
  }

  get firstElementChild(): FakeElement | null {
    return this.children[0] ?? null;
  }

  get nextElementSibling(): FakeElement | null {
    const siblings = this.parent?.children ?? [];
    return siblings[siblings.indexOf(this) + 1] ?? null;
  }

  get nextSibling(): FakeElement | null {
    return this.nextElementSibling;
  }

  // Moves node before ref, or to the end with none, counting the move on the document.
  insertBefore(node: FakeElement, ref: FakeElement | null): void {
    node.remove();
    node.parent = this;
    const at = ref === null ? -1 : this.children.indexOf(ref);
    this.children.splice(at < 0 ? this.children.length : at, 0, node);
    this.ownerDocument.moves += 1;
  }

  blur(): void {
    if (this.ownerDocument.activeElement === this) {
      this.ownerDocument.activeElement = null;
    }
  }

  get isConnected(): boolean {
    return this === this.ownerDocument.body || this.parent?.isConnected === true;
  }

  get parentElement(): FakeElement | null {
    return this.parent ?? null;
  }

  // A selector list of compounds: *, a tag, classes, [name], [name="value"] (with an optional i
  // flag) and :not() of a list. A combinator or any other pseudo-class matches nothing.
  matches(selector: string): boolean {
    return selectorList(selector).some((entry) => this.matchesCompound(entry));
  }

  private matchesCompound(part: string): boolean {
    if (part === "button:not([disabled])") {
      return this.tagName.toLowerCase() === "button" && !this.disabled;
    }
    if (part === "[tabindex]") {
      return this.tabIndex >= 0;
    }
    if (part === ":disabled") {
      return this.disabled || this.attributes.has("disabled");
    }
    if (part === "[inert]") {
      return this.inert || this.attributes.has("inert");
    }
    if (part === "[hidden]") {
      return this.hidden || this.attributes.has("hidden");
    }
    const tag = /^(?:\*|[a-z][a-z0-9-]*)/i.exec(part)?.[0] ?? "";
    if (tag !== "" && tag !== "*" && tag.toLowerCase() !== this.tagName.toLowerCase()) {
      return false;
    }
    let rest = part.slice(tag.length);
    if (rest === "") {
      return tag !== "";
    }
    while (rest !== "") {
      const name = /^\.([\w-]+)/.exec(rest);
      const attribute = /^\[([\w-]+)(?:="([^"]*)"(\s+i)?)?\]/.exec(rest);
      if (name !== null) {
        if (!this.classList.contains(name[1]!)) {
          return false;
        }
        rest = rest.slice(name[0].length);
      } else if (attribute !== null) {
        const [, key, value, insensitive] = attribute;
        const actual =
          this.attributes.get(key!) ?? (key === "type" && this.type !== "" ? this.type : null);
        const same = (a: string, b: string) =>
          insensitive === undefined ? a === b : a.toLowerCase() === b.toLowerCase();
        if (actual === null || (value !== undefined && !same(actual, value))) {
          return false;
        }
        rest = rest.slice(attribute[0].length);
      } else if (rest.startsWith(":not(")) {
        const end = closingParen(rest, ":not(".length - 1);
        if (end < 0 || this.matches(rest.slice(":not(".length, end))) {
          return false;
        }
        rest = rest.slice(end + 1);
      } else {
        return false;
      }
    }
    return true;
  }

  closest(selector: string): FakeElement | null {
    if (this.matches(selector)) {
      return this;
    }
    return this.parentElement?.closest(selector) ?? null;
  }

  hasAttribute(name: string): boolean {
    return (
      this.attributes.has(name) ||
      (name === "inert" && this.inert) ||
      (name === "hidden" && this.hidden)
    );
  }

  querySelector(selector: string): FakeElement | null {
    return this.all().find((element) => element !== this && element.matches(selector)) ?? null;
  }

  querySelectorAll(selector: string): FakeElement[] {
    return this.all().filter((element) => element.matches(selector));
  }

  contains(node: unknown): boolean {
    return node === this || this.children.some((child) => child.contains(node));
  }

  focus(): void {
    this.ownerDocument.activeElement = this;
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  hasPointerCapture(): boolean {
    return false;
  }

  remove(): void {
    if (this.parent !== undefined) {
      this.parent.children = this.parent.children.filter((child) => child !== this);
      this.parent = undefined;
    }
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
    if (name === "inert") {
      this.inert = false;
    }
  }

  toggleAttribute(name: string, force?: boolean): boolean {
    const present = force ?? !this.hasAttribute(name);
    if (present) {
      this.setAttribute(name, "");
    } else {
      this.removeAttribute(name);
    }
    return present;
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
    if (name === "inert") {
      this.inert = true;
    }
  }

  // Every element under this one, depth first.
  all(): FakeElement[] {
    return this.children.flatMap((child) => [child, ...child.all()]);
  }
}

// Listens as a document does, for the kit's input-modality tracking.
export class FakeDocument extends FakeTarget {
  // As a document with nothing focused may report, null rather than undefined.
  activeElement: FakeElement | null = null;
  // How many times an element was moved by insertBefore.
  moves = 0;
  // Timers never fire: a test sees what a timer would undo still in place.
  readonly body = this.createElement("body");
  // Where the Kit's root-free hold dispatcher listens; fake events never propagate to it.
  readonly documentElement = this.createElement("html");
  hidden = false;
  readonly defaultView = Object.assign(new FakeTarget(), {
    Element: FakeElement,
    HTMLButtonElement: FakeElement,
    HTMLElement: FakeElement,
    MutationObserver: class {
      observe(): void {}
      disconnect(): void {}
    },
    Node: FakeElement,
    clearTimeout: (timer?: number) => {
      void timer;
    },
    // An element's inline style stands for its computed style.
    getComputedStyle: (element: FakeElement) => element.style,
    performance: { now: () => 0 },
    setTimeout: (callback: () => void, delay?: number) => {
      void callback;
      void delay;
      return 0;
    },
  });

  createElement(tagName: string): FakeElement {
    return new FakeElement(this, tagName);
  }

  createElementNS(namespace: string | null, tagName: string): FakeElement {
    const element = this.createElement(tagName);
    element.namespaceURI = namespace;
    return element;
  }
}

// The views mounted in a layer element, in order: a modal view in place of the host that holds
// its backdrop and companions, and a page's dialog in place of the kit frame that holds it.
export function layerViews(element: FakeElement): FakeElement[] {
  return element.children.flatMap((child) =>
    child.className === "adw-modal-host"
      ? (child.children[1]?.children.slice(0, 1) ?? [])
      : child.classList.contains("ui-modal-frame") && child.getAttribute("role") !== "dialog"
        ? child.children.filter((view) => view.getAttribute("role") === "dialog")
        : [child],
  );
}

// A layer over doc's fake element at scale.
export function fakeLayer(
  doc: FakeDocument,
  scale: DomScale,
): { element: FakeElement; layer: UiLayer } {
  const element = doc.createElement("div");
  doc.body.append(element);
  const layer = {
    assetStatus: () => "ready",
    dispose: () => undefined,
    element,
    failedAssets: () => [],
    fonts: [],
    input: createModalInputGate(),
    modal: createModalLayer(element as unknown as HTMLElement),
    onReady: () => () => undefined,
    onScale: () => () => undefined,
    press: createPressAdmission(() => false),
    ready: () => true,
    requireAssets: () => undefined,
    retryAssets: () => undefined,
    reveal: () => ({ cancel: () => undefined, revealed: Promise.resolve(true) }),
    scale: () => scale,
    update: () => undefined,
  } as unknown as UiLayer;
  return { element, layer };
}

// A FontFace whose loads settle when the test says, for stubbing the global the kit's required
// fonts construct: each load joins loads, to be resolved or rejected.
export interface FakeFontLoad {
  readonly family: string;
  reject(): void;
  resolve(): void;
}

export function fakeFontFace(loads: FakeFontLoad[]): typeof FontFace {
  return class {
    status: FontFaceLoadStatus = "unloaded";
    readonly family: string;
    readonly loaded: Promise<this>;
    private settle!: { reject(error: Error): void; resolve(): void };

    constructor(family: string) {
      this.family = family;
      this.loaded = new Promise<this>((resolve, reject) => {
        this.settle = { reject, resolve: () => resolve(this) };
      });
    }

    load(): Promise<this> {
      this.status = "loading";
      loads.push({
        family: this.family,
        reject: () => {
          this.status = "error";
          this.settle.reject(new Error(`${this.family} unavailable`));
        },
        resolve: () => {
          this.status = "loaded";
          this.settle.resolve();
        },
      });
      return this.loaded;
    }
  } as unknown as typeof FontFace;
}

// A document's font set, as far as the kit's required fonts use it, with the faces it holds.
export function fakeFontSet(): Pick<FontFaceSet, "add" | "delete"> & {
  readonly faces: ReadonlySet<FontFace>;
} {
  const faces = new Set<FontFace>();
  return {
    add(face) {
      faces.add(face);
      return this as unknown as FontFaceSet;
    },
    delete: (face) => faces.delete(face),
    faces,
  };
}
