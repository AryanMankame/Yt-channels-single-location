import { Component, type ReactNode } from "react";
import { Row } from "../screens/Support";
import { ANYWHERE, REGIONS, regionHere } from "../support";

/**
 * The last net. When something in the app throws, what is left on the screen
 * still has to help: a breath, a way to start again, and people. It uses
 * nothing that could be the cause: no store, no session, no picture.
 */
export class Net extends Component<{ onAgain: () => void; children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  again = () => {
    this.props.onAgain();
    this.setState({ broken: false });
  };
  override render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="pad-x mx-auto flex min-h-dvh w-full max-w-[36rem] flex-col justify-center gap-3 py-10">
        <h1 className="voice text-[1.85rem] leading-[1.2]">Something in the app broke. It wasn&apos;t you.</h1>
        <p className="text-soft">Let one long breath out first. Then start again.</p>
        <button type="button" className="btn btn-step my-3" onClick={this.again}>
          Start again
        </button>
        {(REGIONS[regionHere() ?? ""]?.lines ?? []).map((l) => (
          <Row key={l.name} line={l} />
        ))}
        <Row line={ANYWHERE} />
      </main>
    );
  }
}
