import { useEffect } from 'react';

const BASE_TITLE = 'Article Quiz';

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${BASE_TITLE}` : `${BASE_TITLE} — Turn Any Article into a Quiz with AI`;
    return () => {
      document.title = BASE_TITLE;
    };
  }, [title]);
}
