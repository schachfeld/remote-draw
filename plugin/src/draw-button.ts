import type { PluginActionContext, PluginFrontendContext, PluginTopBarMountContext } from "learnharness-plugin-api";
import { REMOTE_DRAW } from "./icons.ts";

export type SessionAction = Extract<PluginActionContext, { surface: "session" }>;
/** Reserved for the longer label. Kept small: a control that does not fit moves
 * into the host's More menu, where it is only mounted while the menu is open. */
export const BUTTON_WIDTH = 136;
export interface DrawButtonHost {
  /** A drawing would go with this session's next submission. */
  pending(sessionId: string): boolean;
  toggle(context: SessionAction): void;
  /** The control appeared on a page, so its session can be read now. */
  mounted(): void;
  report(error: unknown): void;
}
interface Mount { context: PluginTopBarMountContext; sessionId?: string; show(pending: boolean): void }

/** The top-bar button. It is a custom control rather than a placed action
 * because only a mounted control may read its page's session without a click. */
export class DrawButton {
  private readonly mounts = new Set<Mount>();
  constructor(private readonly host: DrawButtonHost) {}

  register(ctx: Pick<PluginFrontendContext, "registerTopBarItem">): () => void {
    return ctx.registerTopBarItem({
      id: "session-remote-draw", label: "Remote draw", width: BUTTON_WIDTH, sessions: ["teaching", "practice"],
      mount: (container, context) => {
        const button = document.createElement("button"), icon = document.createElement("span"), text = document.createElement("span");
        button.type = "button"; button.className = "remote-draw-button";
        icon.innerHTML = REMOTE_DRAW; icon.className = "remote-draw-button-icon"; icon.setAttribute("aria-hidden", "true");
        text.className = "remote-draw-button-text";
        button.append(icon, text); container.append(button);
        const off = this.attach(context, pending => {
          const name = pending ? "Remote draw (unsent)" : "Remote draw";
          text.textContent = pending ? "Draw (unsent)" : name;
          button.title = name; button.setAttribute("aria-label", name);
        });
        button.onclick = () => this.press(context);
        return () => { button.onclick = null; off(); button.remove(); };
      },
    });
  }
  /** The session page in front, or undefined on other pages and while the
   * control is hidden in the closed More menu. */
  currentSession(): SessionAction | undefined {
    for (const mount of [...this.mounts].reverse()) {
      const session = this.read(mount.context);
      if (session) { mount.sessionId = session.sessionId; return session; }
    }
    return undefined;
  }
  /** Show whether the drawing is unsent. Ink arrives often and reading a page
   * copies its whole history, so each mount looks up its session only once. */
  refresh(): void {
    for (const mount of this.mounts) {
      mount.sessionId ??= this.read(mount.context)?.sessionId;
      mount.show(mount.sessionId !== undefined && this.host.pending(mount.sessionId));
    }
  }
  attach(context: PluginTopBarMountContext, show: Mount["show"]): () => void {
    const mount: Mount = { context, show };
    this.mounts.add(mount);
    this.refresh(); this.host.mounted();
    return () => { this.mounts.delete(mount); };
  }
  press(context: PluginTopBarMountContext): void {
    try {
      const session = this.read(context);
      if (session) this.host.toggle(session);
    } catch (error) { this.host.report(error); }
  }
  private read(context: PluginTopBarMountContext): SessionAction | undefined {
    if (context.signal.aborted) return undefined;
    try {
      const value = context.readContext();
      return value?.surface === "session" ? value : undefined;
    } catch (error) { this.host.report(error); return undefined; }
  }
}
