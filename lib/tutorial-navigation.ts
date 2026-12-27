import type { MakeupStyle } from './makeup-catalog';

export type TutorialRequest = { style: MakeupStyle | null; requestId: number };

/** An explicit learning action must refocus its content even for the same look.
 * The revision is an intent signal, not a React key: same-look progress survives. */
export function requestTutorial(current: TutorialRequest, style?: MakeupStyle): TutorialRequest {
  return { style: style || null, requestId: current.requestId + 1 };
}
