import { Component, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "~/components/ui/button";

type Props = {
  children: ReactNode;
  fallback?: ReactNode;
};

type State = {
  hasError: boolean;
  error: Error | null;
};

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <AlertTriangle className="mb-4 size-10 text-solar" />
          <h2 className="mb-2 text-lg font-semibold text-ink">
            Something went wrong
          </h2>
          <p className="mb-6 max-w-sm text-sm text-muted">
            {this.state.error?.message || "An unexpected error occurred."}
          </p>
          <Button
            variant="secondary"
            onClick={() => this.setState({ hasError: false, error: null })}
          >
            Try again
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
