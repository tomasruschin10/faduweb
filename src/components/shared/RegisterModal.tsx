import React, { useEffect, useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { createUser } from '@/services/auth.service';
import { login } from '@/stores/authStore';
import { track } from '@/lib/amplitude';
import { toast } from 'sonner';

interface RegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginClick: () => void;
  initialEmail?: string;
}

function GoogleIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}

const RegisterModal: React.FC<RegisterModalProps> = ({ isOpen, onClose, onLoginClick, initialEmail = '' }) => {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setEmail(initialEmail);
      setPassword('');
      setError(null);
    }
  }, [isOpen, initialEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password;

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Ingresá un email válido');
      return;
    }
    if (trimmedPassword.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    track('Registro intentado');
    setError(null);
    setIsSubmitting(true);

    // Generate a username from the email local part + random suffix
    const localPart = trimmedEmail.split('@')[0].replace(/[^a-z0-9._]/gi, '').toLowerCase().slice(0, 20);
    const username = `${localPart}_${Math.random().toString(36).slice(2, 7)}`;

    // Use the email local part as a placeholder name so it's human-readable
    // if the user abandons onboarding. Onboarding step 1 lets them set their real name.
    const nameFromEmail = localPart;

    try {
      const { token, refreshToken } = await createUser({
        email: trimmedEmail,
        password: trimmedPassword,
        name: nameFromEmail,
        lastname: '',
        username,
        apple_user: false,
        emailError: null,
        passwordError: null,
        role_id: 2,
      });
      login(token, refreshToken);
      track('Registro exitoso');
      toast('Bienvenido/a a Muy App', {
        description: 'Completá tu perfil para personalizar tu panel.',
        duration: 2000,
        position: 'top-center',
      });
      onClose();
      window.location.href = '/onboarding';
    } catch (err: any) {
      console.error('Error durante el registro:', err);
      track('Registro fallido', { status: err?.response?.status ?? null });
      if (err?.response?.status === 400) {
        setError('Ese email ya está registrado');
      } else {
        setError('Ocurrió un error. Intentá de nuevo.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 px-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      {/* Panel */}
      <div className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl p-8">
        {/* Close */}
        <button
          onClick={onClose}
          disabled={isSubmitting}
          className="absolute right-4 top-4 text-neutral-400 hover:text-neutral-600 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <h2 className="text-2xl font-bold text-neutral-900 text-center mb-1">Creá tu cuenta</h2>
        <p className="text-sm font-medium text-[#EB5E29] text-center mb-1">Sumate a 16 mil estudiantes de la UBA.</p>
        <p className="text-sm text-neutral-500 text-center mb-6">Es gratis, siempre.</p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="email"
            value={email}
            onChange={e => { setEmail(e.target.value); setError(null); }}
            placeholder="Email"
            autoComplete="email"
            disabled={isSubmitting}
            className="w-full px-4 py-3.5 rounded-xl border border-neutral-200 text-neutral-900 text-sm placeholder:text-neutral-400 focus:outline-none focus:border-[#EB5E29] transition-colors"
          />
          <input
            type="password"
            value={password}
            onChange={e => { setPassword(e.target.value); setError(null); }}
            placeholder="Contraseña (mín. 6 caracteres)"
            autoComplete="new-password"
            disabled={isSubmitting}
            className="w-full px-4 py-3.5 rounded-xl border border-neutral-200 text-neutral-900 text-sm placeholder:text-neutral-400 focus:outline-none focus:border-[#EB5E29] transition-colors"
          />

          {error && (
            <p className="text-xs text-red-500 -mt-1 pl-1">{error}</p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-1 w-full bg-[#EB5E29] text-white font-semibold py-3.5 rounded-xl hover:bg-[#D85A30] transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Creando cuenta...</>
            ) : (
              'Continuar'
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3 my-5">
          <div className="flex-1 h-px bg-neutral-200" />
          <span className="text-xs text-neutral-400 font-medium">o</span>
          <div className="flex-1 h-px bg-neutral-200" />
        </div>

        {/* Social placeholders */}
        <div className="flex flex-col gap-2.5">
          <button
            disabled
            className="w-full flex items-center justify-center gap-3 py-3 rounded-xl border border-neutral-200 text-neutral-400 text-sm font-medium cursor-not-allowed opacity-60"
          >
            <GoogleIcon />
            Continuar con Google
          </button>
          <button
            disabled
            className="w-full flex items-center justify-center gap-3 py-3 rounded-xl border border-neutral-200 text-neutral-400 text-sm font-medium cursor-not-allowed opacity-60"
          >
            <AppleIcon />
            Continuar con Apple
          </button>
        </div>

        {/* Login link */}
        <p className="mt-6 text-center text-sm text-neutral-500">
          ¿Ya tenés cuenta?{' '}
          <button
            onClick={() => { onClose(); onLoginClick(); }}
            className="font-semibold text-[#EB5E29] hover:underline"
          >
            Iniciar sesión
          </button>
        </p>

        {/* Terms */}
        <p className="mt-4 text-[11px] text-neutral-400 text-center leading-snug">
          Al continuar aceptás los{' '}
          <a href="/terminos" className="underline hover:text-neutral-600">Términos de uso</a>
          {' '}y la{' '}
          <a href="/privacidad" className="underline hover:text-neutral-600">Política de privacidad</a>.
        </p>
      </div>
    </div>
  );
};

export default RegisterModal;
