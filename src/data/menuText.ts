import type { MenuText } from "./types.ts";

// The menus' and pages' text. A {name} is filled in by the game, and src/home/menuText.ts
// lists the names each line may use.
export const MENU_TEXT = {
  celebration: {
    button: "Nice!",
    titleMany: "{count} badges earned!",
    titleOne: "Badge earned!",
  },
  cheats: {
    add: "Add {cash}",
    groups: {
      money: "Money",
      unlocks: "Unlocks",
    },
    invincible: "Invincible owners",
    invincibleNote: "Owners lose no hearts.",
    open: "Cheats",
    ownDogSlots: "Unlock Dog Slots",
    ownDogs: "Unlock Dogs",
    ownGear: "Unlock Gear",
    reset: {
      cancel: "Cancel",
      confirm: "Reset",
      note: "Your save and badges start over. Settings stay.",
      title: "Reset save?",
    },
    resetSave: "Reset save",
    startAt: "Start at",
    title: "Cheats",
    unlockWalkers: "Unlock Walkers",
  },
  common: {
    // Every panel's close control's accessible name: screen readers announce it.
    close: "Close",
    // The close control's name where another of the panel's buttons is also named close.
    closeTitled: "Close {title}",
  },
  end: {
    earnings: {
      cardCosts: "Card costs",
      cashLost: "Cash lost",
      fees: "Pay",
      fullPack: "Walk bonus",
      luckyFinds: "Lucky finds",
      start: "Start cash",
      tips: "Tips",
    },
    firedYou: "{owner} fired you!",
    headHome: "Back to title",
    newBest: "New best!",
    titles: {
      finished: "What a walk!",
      noDogs: "Out of dogs for today",
      wentHome: "Home sweet home",
    },
    total: "Total",
    zonesWalked: "Route",
  },
  help: {
    gotIt: "Got it",
    heading: "How to walk",
    next: "Next",
    pageCount: "Page {n} of {total}",
    previous: "Previous",
  },
  menu: { title: "Menu" },
  // The leave button of the Help, Logbook and Pet shop pages.
  pageBack: "Back",
  pause: {
    action: "Pause",
    headHome: "End walk",
    help: "Help",
    note: "Ending now keeps {kept} of {cash}.",
    noteAll: "Ending now keeps all {cash}.",
    resume: "Resume",
    settings: "Settings",
    title: "Paused",
  },
  settings: {
    effects: "Sound effects",
    // The FPS counter's state below its switch, worded for a display control.
    hidden: "Hidden",
    install: "Install",
    installDescription: "A cozy pixel-art lane runner about walking dogs.",
    motion: "Reduced motion",
    motionNote: "Skips shakes, bobs, confetti and decorative movers.",
    music: "Music",
    muted: "Muted",
    off: "Off",
    on: "On",
    shown: "Shown",
    sound: "Sound",
    soundNote: "Controls music and effects.",
    title: "Settings",
    volume: "{percent}%",
  },
  stats: {
    badgeDifficulty: { easy: "Easy", hard: "Hard", medium: "Medium" },
    badgeEarned: "Earned",
    badgeLine: '"{line}"',
    badgeLocked: "Locked",
    badgeProgress: "{have}/{need}",
    dogSummary: {
      fired: "{count} fired",
      neighbourhoods: { one: "{count} neighbourhood", other: "{count} neighbourhoods" },
      walks: { one: "{count} walk", other: "{count} walks" },
    },
    earnedCount: "{earned}/{total} earned",
    overall: {
      bestRun: "Most earned in one walk",
      bestRunDogs: "That walk's dogs",
      bestRunZones: "That walk's neighbourhoods",
      bestZone: "Most neighbourhoods in one walk",
      lifetime: "Lifetime earnings",
      timesFired: "Times fired",
    },
    sections: {
      overall: "Overall",
      runs: "How walks ended",
    },
    tabs: {
      badges: "Badges",
      dogs: "Dogs",
      runs: "Walks",
    },
    timesFiredBy: "{count} (most: {owner})",
    title: "Logbook",
    walkSummary: {
      dogsWalked: { one: "{count} dog walked", other: "{count} dogs walked" },
      outcomes: {
        finished: "{count} finished",
        noDogs: "{count} out of dogs",
        wentHome: "{count} headed home",
      },
      started: { one: "{count} walk started", other: "{count} walks started" },
    },
  },
} as const satisfies MenuText;
