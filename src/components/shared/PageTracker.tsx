import { useEffect } from 'react';
import { track } from '@/lib/amplitude';

export function PageTracker() {
  useEffect(() => {
    track('Page View', {
      page_path: window.location.pathname,
      page_title: document.title,
    });
  }, []);
  return null;
}
