import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { b2b, type PanelAccess } from '../lib/b2b';
import type { User } from '@supabase/supabase-js';

const NO_ACCESS: PanelAccess = { kodevant: false, role: null, companyId: null, companyName: null };

interface AdminAuthState {
  isAdmin: boolean;        // administrador de Kodevant
  access: PanelAccess;     // qué puede ver: todo, o solo su empresa
  canEnter: boolean;       // administrador o persona con rol en una empresa
  user: User | null;
  loading: boolean;
  error: string | null;
}

async function readAccess(userId: string): Promise<PanelAccess> {
  // 1) ¿es administrador de Kodevant?  2) ¿tiene rol en una empresa?
  const [{ data: profile, error: profileError }, accessResult] = await Promise.all([
    supabase.from('profiles').select('is_admin').eq('id', userId).single(),
    b2b.access().catch(() => NO_ACCESS),
  ]);
  if (profileError) throw profileError;
  const access = accessResult;
  if (profile?.is_admin === true) {
    return { ...access, kodevant: true, role: 'kodevant' };
  }
  return access;
}

export function useAdminAuth() {
  const [state, setState] = useState<AdminAuthState>({
    isAdmin: false,
    access: NO_ACCESS,
    canEnter: false,
    user: null,
    loading: true,
    error: null,
  });

  const check = useCallback(async () => {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!session?.user) {
      setState({ isAdmin: false, access: NO_ACCESS, canEnter: false, user: null, loading: false, error: null });
      return;
    }
    const access = await readAccess(session.user.id);
    const isAdmin = access.kodevant;
    const canEnter = isAdmin || ['hr', 'company_admin', 'psychologist'].includes(access.role ?? '');
    setState({
      isAdmin,
      access,
      canEnter,
      user: session.user,
      loading: false,
      error: canEnter ? null : 'Tu cuenta no tiene permisos para entrar al panel.',
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    check().catch((err) => {
      if (!cancelled) {
        setState({ isAdmin: false, access: NO_ACCESS, canEnter: false, user: null, loading: false, error: err instanceof Error ? err.message : 'Error al verificar permisos.' });
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setState({ isAdmin: false, access: NO_ACCESS, canEnter: false, user: null, loading: false, error: null });
      } else if (event === 'SIGNED_IN') {
        check().catch(() => undefined);
      }
    });
    return () => { cancelled = true; subscription.unsubscribe(); };
  }, [check]);

  const signIn = useCallback(async (email: string, password: string) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
      if (!data.user) throw new Error('No se pudo iniciar sesión.');
      const access = await readAccess(data.user.id);
      const isAdmin = access.kodevant;
      const canEnter = isAdmin || ['hr', 'company_admin', 'psychologist'].includes(access.role ?? '');
      if (!canEnter) {
        await supabase.auth.signOut();
        setState({ isAdmin: false, access: NO_ACCESS, canEnter: false, user: null, loading: false, error: 'Tu cuenta no tiene permisos para entrar al panel.' });
        return;
      }
      setState({ isAdmin, access, canEnter, user: data.user, loading: false, error: null });
    } catch (err) {
      setState({ isAdmin: false, access: NO_ACCESS, canEnter: false, user: null, loading: false, error: err instanceof Error ? err.message : 'Error al iniciar sesión.' });
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setState({ isAdmin: false, access: NO_ACCESS, canEnter: false, user: null, loading: false, error: null });
  }, []);

  return {
    isAdmin: state.isAdmin,
    access: state.access,
    canEnter: state.canEnter,
    user: state.user,
    loading: state.loading,
    error: state.error,
    signIn,
    signOut,
  };
}
