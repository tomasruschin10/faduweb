import React, { useEffect, useState } from 'react';
import { /* Select, SelectContent, SelectItem, SelectTrigger, SelectValue */ } from "@/components/ui/select";
import { useStore } from '@nanostores/react';
import { faculties, selectedFaculty, setFaculty, initFaculty, loadingFaculties, fetchFaculties } from '@/stores/facultyStore';
// Avoid using lucide-react in SSR-sensitive paths to prevent SVG attribute differences
import { getCurrentUser, isAuthenticated } from '@/stores/authStore';
import { trackFilterChange } from '@/lib/analytics';

const FacultySelector: React.FC = () => {
  const $selectedFaculty = useStore(selectedFaculty);
  const $faculties = useStore(faculties);
  const $loadingFaculties = useStore(loadingFaculties);
  const $isauthenticated = useStore(isAuthenticated);
  const $currentUser = getCurrentUser(); 

  // Client-only states to avoid server/client rendering differences.
  const [clientValue, setClientValue] = useState<string | undefined>(undefined);
  const [clientDisabled, setClientDisabled] = useState<boolean>(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Inicializar las facultades y la selección al montar el componente
    const initialize = async () => {
      if ($faculties.length === 0) {
        await fetchFaculties();
      }
      await initFaculty();
    };
    
    initialize();
  }, []);


  useEffect(() => {
    // Run after mount to keep initial SSR and first client render identical.
    setMounted(true);
    setClientDisabled(!!$isauthenticated);
    const val = $currentUser
      ? $currentUser.faculty_id?.toString()
      : $selectedFaculty
      ? $selectedFaculty.id.toString()
      : undefined;
    setClientValue(val);

    if ($isauthenticated && $currentUser) {
      if ($currentUser.faculty_id) {
        handleFacultyChange($currentUser.faculty_id.toString(), false);
      }
    }
  }, [$isauthenticated, $faculties, $selectedFaculty]);

  const handleFacultyChange = (value: string, trackEvent: boolean = true) => {
    const faculty = $faculties.find(f => f.id.toString() === value);
    if (faculty) {
      setFaculty(faculty);
      
      // Solo trackear si es un cambio manual del usuario (no automático)
      if (trackEvent) {
        trackFilterChange('faculty', value, faculty.title);
      }
    }
  };

  // Don't short-circuit on loading — render stable structure below so
  // server and client markup stay consistent during hydration.

  // Render a native <select> so SSR and client markup remain identical.
  // Styling mimics the Radix trigger.
  const hasFaculties = $faculties.length > 0;
  const defaultValue = hasFaculties
    ? $currentUser
      ? $currentUser.faculty_id?.toString() || ''
      : $selectedFaculty
      ? $selectedFaculty.id.toString()
      : ''
    : '';

  // Always render the interactive Select on both server and client so
  // the DOM output remains identical and avoids hydration mismatches.

  // Before client mount, render a single placeholder option so SSR and
  // the first client render match exactly. After mount, populate options
  // and switch to controlled `value` to reflect the current selection.
  if (!mounted) {
    return (
      <div className="w-full md:w-[180px] flex items-center gap-2 h-10 px-3 py-2 border rounded-md">
        <select
          className="border-input flex w-full items-center gap-2 h-10 px-3 py-2 rounded-md text-sm bg-transparent"
          onChange={(e) => handleFacultyChange(e.target.value, true)}
          aria-label="Seleccionar facultad"
        >
          <option value="">Seleccionar facultad</option>
        </select>
      </div>
    );
  }

  return (
    <select
      className="border-input w-full h-9 min-w-0 rounded-md border bg-transparent px-3 py-2 text-sm text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50"
      style={{ color: 'var(--foreground)' }}
      value={clientValue ?? ''}
      disabled={clientDisabled || !hasFaculties}
      onChange={(e) => handleFacultyChange(e.target.value, true)}
      aria-label="Seleccionar facultad"
    >
      <option value="">Seleccionar facultad</option>
      {hasFaculties &&
        $faculties.map((faculty) => (
          <option key={faculty.id} value={faculty.id.toString()}>
            {faculty.title}
          </option>
        ))}
    </select>
  );
};

export default FacultySelector;