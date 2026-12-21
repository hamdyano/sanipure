import { Component, type ReactNode } from "react";
import { useLocation } from "react-router-dom";

interface Props {
  pathname: string;
  children: ReactNode;
}

interface State {
  failed: boolean;
}

class Boundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  // Going to another page clears the message.
  componentDidUpdate(previous: Props) {
    if (this.state.failed && previous.pathname !== this.props.pathname) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div
        role="alert"
        className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center text-white"
      >
        <p className="text-lg">This page couldn't be loaded. Check your connection and try again.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="cursor-pointer rounded-full border border-white px-6 py-2 transition-colors hover:bg-white hover:text-black"
        >
          Reload page
        </button>
      </div>
    );
  }
}

// Keeps the header and footer usable when a page fails to load, instead of
// the whole site going blank.
const PageErrorBoundary = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();
  return <Boundary pathname={pathname}>{children}</Boundary>;
};

export default PageErrorBoundary;
