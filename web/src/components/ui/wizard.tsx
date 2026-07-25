import { Check, ChevronLeft, ChevronRight } from "lucide-react";
/**
 * Composant de formulaire multi-etapes (wizard).
 *
 * Features:
 *   - Progress indicator with clickable steps
 *   - Back/Next/Submit navigation
 *   - Step validation before proceeding
 *   - Keyboard navigation support
 */
import { type ReactNode, useCallback } from "react";
import { cn } from "~/lib/utils";
import { Button } from "./button";

type Step = {
  id: string;
  label: string;
  content: ReactNode;
};

type WizardProps = {
  steps: Step[];
  currentStep: number;
  completedSteps: number[];
  onStepChange: (step: number) => void;
  onNext: () => void;
  onBack: () => void;
  onSubmit: () => void;
  canProceed: boolean;
  isSubmitting: boolean;
  error?: string | null;
};

export function Wizard({
  steps,
  currentStep,
  completedSteps,
  onStepChange,
  onNext,
  onBack,
  onSubmit,
  canProceed,
  isSubmitting,
  error,
}: WizardProps) {
  const isLastStep = currentStep === steps.length - 1;
  const isFirstStep = currentStep === 0;

  const handleStepClick = useCallback(
    (stepIndex: number) => {
      // Allow clicking on completed steps or current step
      if (stepIndex <= currentStep || completedSteps.includes(stepIndex)) {
        onStepChange(stepIndex);
      }
    },
    [currentStep, completedSteps, onStepChange],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowLeft" && !isFirstStep) {
        onBack();
      } else if (e.key === "ArrowRight" && !isLastStep && canProceed) {
        onNext();
      }
    },
    [isFirstStep, isLastStep, canProceed, onBack, onNext],
  );

  return (
    <div className="w-full" onKeyDown={handleKeyDown}>
      {/* Progress Indicator */}
      <nav aria-label="Progress" className="mb-8">
        <ol className="flex items-center">
          {steps.map((step, index) => {
            const isCompleted = completedSteps.includes(index);
            const isCurrent = index === currentStep;
            const isClickable = index <= currentStep || isCompleted;

            return (
              <li
                key={step.id}
                className={cn(
                  "flex items-center",
                  index < steps.length - 1 && "flex-1",
                )}
              >
                <button
                  type="button"
                  onClick={() => handleStepClick(index)}
                  disabled={!isClickable}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isClickable && "cursor-pointer hover:bg-surface",
                    !isClickable && "cursor-not-allowed",
                    isCurrent && "bg-solar/20 text-solar",
                    isCompleted && !isCurrent && "text-stellar",
                    !isCurrent && !isCompleted && "text-muted",
                  )}
                  aria-current={isCurrent ? "step" : undefined}
                >
                  <span
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full text-xs font-bold",
                      isCurrent && "bg-solar text-night",
                      isCompleted && !isCurrent && "bg-stellar/20 text-stellar",
                      !isCurrent && !isCompleted && "bg-surface text-muted",
                    )}
                  >
                    {isCompleted && !isCurrent ? (
                      <Check className="size-4" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span className="hidden sm:inline">{step.label}</span>
                </button>
                {index < steps.length - 1 && (
                  <div
                    className={cn(
                      "mx-2 h-0.5 flex-1",
                      isCompleted ? "bg-stellar/40" : "bg-border",
                    )}
                  />
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Error Message */}
      {error && (
        <div className="mb-6 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Step Content */}
      <div>{steps[currentStep]?.content}</div>

      {/* Navigation Buttons */}
      <div className="mt-8 flex items-center justify-between gap-4">
        <Button
          type="button"
          variant="secondary"
          onClick={onBack}
          disabled={isFirstStep}
          className={cn(isFirstStep && "invisible")}
        >
          <ChevronLeft className="size-4" />
          Retour
        </Button>

        {isLastStep ? (
          <Button
            type="button"
            variant="primary"
            onClick={onSubmit}
            disabled={!canProceed || isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-night border-t-transparent" />
                Envoi...
              </>
            ) : (
              "Soumettre"
            )}
          </Button>
        ) : (
          <Button
            type="button"
            variant="primary"
            onClick={onNext}
            disabled={!canProceed}
          >
            Suivant
            <ChevronRight className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
