import React, { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { isAuthenticated } from '@/stores/authStore';
import { openLoginModal } from '@/stores/modalStore';
import { createOpinion } from '@/services/opinion.service';
import { toast } from 'sonner';
import type { OpinionPayload } from '@/interfaces/Opinion';
import CreateOpinionModal from './CreateOpinionModal';

interface Props {
  subjectId: number;
  subjectName: string;
  chairs: string[];
  /** Pre-select a specific chair (used from /catedra pages) */
  preselectedChair?: string;
}

const OpinarButtonInner: React.FC<Props> = ({ subjectId, subjectName, chairs, preselectedChair }) => {
  const $isAuthenticated = useStore(isAuthenticated);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleClick = () => {
    if (!$isAuthenticated) {
      toast('Iniciá sesión para opinar', {
        description: 'Creá una cuenta o iniciá sesión para compartir tu experiencia.',
        position: 'top-center',
        duration: 3000,
      });
      openLoginModal();
      return;
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (payload: OpinionPayload) => {
    try {
      await createOpinion(payload);
      setIsModalOpen(false);
      toast.success('¡Opinión publicada!', {
        description: 'Gracias por compartir tu experiencia.',
        position: 'top-center',
        duration: 3000,
      });
    } catch {
      toast.error('No se pudo publicar la opinión', {
        description: 'Intentá de nuevo en unos segundos.',
        position: 'top-center',
        duration: 3000,
      });
    }
  };

  return (
    <>
      <button
        onClick={handleClick}
        className="inline-flex items-center justify-center rounded-xl bg-[#EB5E29] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#D85A30] active:scale-95"
      >
        Opinar esta materia
      </button>

      <CreateOpinionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmit}
        initialSubjectId={subjectId}
        initialSubjectName={subjectName}
        initialChairs={chairs}
        initialChair={preselectedChair}
      />
    </>
  );
};

// Mounted-gate: prevents SSR/nanostore mismatch (renders nothing on server)
const OpinarButton: React.FC<Props> = (props) => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;
  return <OpinarButtonInner {...props} />;
};

export default OpinarButton;
