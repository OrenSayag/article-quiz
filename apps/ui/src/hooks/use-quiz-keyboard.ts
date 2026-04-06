import { useEffect, useRef } from 'react';

export interface QuizKeyboardActions {
  selectOption: (index: number) => void;
  submitAnswer: () => void;
  goNext: () => void;
  goPrev: () => void;
  complete: () => void;
  openSource?: () => void;
  toggleFullscreen?: () => void;
  onEscape?: () => void;
  onHelp?: () => void;
}

export interface QuizKeyboardState {
  isAnswered: boolean;
  selectedIndex: number | null;
  isLastQuestion: boolean;
  disabled?: boolean;
}

export function useQuizKeyboard(
  actions: QuizKeyboardActions,
  state: QuizKeyboardState,
) {
  const actionsRef = useRef(actions);
  actionsRef.current = actions;
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      const { isAnswered, selectedIndex, isLastQuestion, disabled } = stateRef.current;
      if (disabled) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const a = actionsRef.current;

      switch (e.code) {
        case 'Digit1':
        case 'Digit2':
        case 'Digit3':
        case 'Digit4': {
          if (!isAnswered) {
            e.preventDefault();
            a.selectOption(Number(e.code.slice(-1)) - 1);
          }
          break;
        }
        case 'Enter': {
          e.preventDefault();
          if (!isAnswered && selectedIndex !== null) {
            a.submitAnswer();
          } else if (isAnswered && isLastQuestion) {
            a.complete();
          } else if (isAnswered) {
            a.goNext();
          }
          break;
        }
        case 'ArrowRight': {
          e.preventDefault();
          a.goNext();
          break;
        }
        case 'ArrowLeft': {
          e.preventDefault();
          a.goPrev();
          break;
        }
        case 'KeyS': {
          if (a.openSource) {
            e.preventDefault();
            a.openSource();
          }
          break;
        }
        case 'KeyF': {
          if (a.toggleFullscreen) {
            e.preventDefault();
            a.toggleFullscreen();
          }
          break;
        }
        case 'Escape': {
          if (a.onEscape) {
            e.preventDefault();
            a.onEscape();
          }
          break;
        }
      }

      if (e.key === '?' && a.onHelp) {
        e.preventDefault();
        a.onHelp();
      }
    }

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
}
