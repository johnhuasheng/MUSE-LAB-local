/** Request the browser's native warning only while a local photo session exists.
 * No persistence/network access: cancellation leaves all in-memory state intact.
 * Browsers decide whether to show the warning (not guaranteed on mobile). */
export function installSessionLeaveGuard(target: EventTarget, hasPhoto: boolean) {
  if (!hasPhoto) return () => {};
  const warn = (event: Event) => {
    event.preventDefault();
    (event as BeforeUnloadEvent).returnValue = '';
  };
  target.addEventListener('beforeunload', warn);
  return () => target.removeEventListener('beforeunload', warn);
}
