// Events dispatched on window for the scenes to act on. Each is a plain Event with no detail.
export const PHONE_EVENTS = {
  // The tab or app went to the background: pause the run and checkpoint the save.
  appHidden: "app-hidden",
  // The tab or app is in front again.
  appVisible: "app-visible",
  // The update a newer save requires changed state: requiredUpdate says which.
  requiredUpdate: "required-update",
  // A staged update's Update now prompt opened, changed state or closed: updateOffered,
  // updateAccepting and updateAcceptanceFailed say which.
  updateReady: "update-ready",
} as const;

type PhoneEventName = (typeof PHONE_EVENTS)[keyof typeof PHONE_EVENTS];

export function dispatchPhoneEvent(target: EventTarget, name: PhoneEventName): void {
  target.dispatchEvent(new Event(name));
}
