import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';

let maxVisitedIdx =
  typeof window !== 'undefined' && typeof window.history.state?.idx === 'number'
    ? window.history.state.idx
    : 0;

export function useRouteHistory() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const navigate = useNavigate();

  const currentIdx =
    typeof window !== 'undefined' && typeof window.history.state?.idx === 'number'
      ? window.history.state.idx
      : 0;

  const [, setVersion] = useState(0);

  useEffect(() => {
    const idx =
      typeof window.history.state?.idx === 'number'
        ? window.history.state.idx
        : 0;

    if (navigationType === 'PUSH') {
      maxVisitedIdx = idx;
    } else if (navigationType === 'POP') {
      maxVisitedIdx = Math.max(maxVisitedIdx, idx);
    } else if (idx > maxVisitedIdx) {
      maxVisitedIdx = idx;
    }
    setVersion((v) => v + 1);
  }, [location.key, navigationType]);

  const canGoBack = currentIdx > 0;
  const canGoForward = currentIdx < maxVisitedIdx;

  const goBack = () => {
    if (canGoBack) navigate(-1);
  };

  const goForward = () => {
    if (canGoForward) navigate(1);
  };

  return { canGoBack, canGoForward, goBack, goForward };
}
