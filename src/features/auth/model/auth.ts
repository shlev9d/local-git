import { supabase } from '@shared/api/supabase'
import { getAuthErrorMessage } from './errors'

function appOrigin(): string {
  return window.location.origin
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  return { error: error ? getAuthErrorMessage(error) : null }
}

export async function signUpWithEmail(
  email: string,
  password: string,
): Promise<{ error: string | null; needsEmailConfirmation: boolean }> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
  })
  if (error) {
    return { error: getAuthErrorMessage(error), needsEmailConfirmation: false }
  }
  const needsEmailConfirmation = !data.session
  return { error: null, needsEmailConfirmation }
}

export async function signOut(): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signOut()
  return { error: error ? getAuthErrorMessage(error) : null }
}

export async function requestPasswordReset(
  email: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${appOrigin()}/auth/reset-password`,
  })
  return { error: error ? getAuthErrorMessage(error) : null }
}

export async function updatePassword(
  password: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.updateUser({ password })
  return { error: error ? getAuthErrorMessage(error) : null }
}

export async function exchangeAuthCode(
  code: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.exchangeCodeForSession(code)
  return { error: error ? getAuthErrorMessage(error) : null }
}
