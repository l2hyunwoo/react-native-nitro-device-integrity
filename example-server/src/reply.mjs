/**
 * What the app must do about a rejected request. `new-request` means: get a new
 * challenge, make a new token, and send the request again. The other values
 * mean the same as `error.action` in the library.
 *
 * @typedef {'new-request' | 'new-key' | 'ask-user' | 'fix-integration' | 'stop' | 'unknown'} Action
 * @typedef {{ ok: true, result: string } | { ok: false, action: Action, reason?: string }} Reply
 */

/**
 * Rejects a request. `detail` stays in the server log, because it helps an
 * attacker. The app gets `reason` only when the user can fix the problem.
 */
export class Rejection extends Error {
  /**
   * @param {Action} action
   * @param {string} detail
   * @param {string} [reason]
   */
  constructor(action, detail, reason) {
    super(detail);
    this.action = action;
    this.reason = reason;
  }

  /** @returns {Reply} */
  toReply() {
    return this.reason === undefined
      ? { ok: false, action: this.action }
      : { ok: false, action: this.action, reason: this.reason };
  }
}
