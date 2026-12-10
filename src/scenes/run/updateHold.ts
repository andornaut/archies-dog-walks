interface UpdatePause {
  isClosed(): boolean;
  open(): void;
  close(): void;
}

interface HeldUpdate {
  readonly opened: boolean;
  release(): void;
}

// The update prompt holds the walk under its pause menu and owns the menu only when it opens one
// for the walk. Back goes to the prompt (Game Kit's back interceptor), never to the walk.
export class UpdateHold {
  private readonly menu: UpdatePause;

  constructor(menu: UpdatePause) {
    this.menu = menu;
  }

  hold(): HeldUpdate {
    const closed = this.menu.isClosed();
    if (closed) {
      this.menu.open();
    }
    const opened = closed && !this.menu.isClosed();
    return {
      opened,
      release: () => {
        if (opened) {
          this.menu.close();
        }
      },
    };
  }
}
