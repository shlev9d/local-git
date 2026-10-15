const MESSAGE_BY_CODE: Record<string, string> = {
  invalid_credentials: 'Неверный email или пароль',
  email_not_confirmed: 'Подтвердите email — ссылка в письме',
  user_already_exists: 'Пользователь с таким email уже есть',
  over_email_send_rate_limit: 'Слишком много писем. Подождите немного',
  weak_password: 'Пароль слишком слабый',
  same_password: 'Новый пароль совпадает со старым',
}

export function getAuthErrorMessage(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'Не удалось выполнить запрос. Попробуйте ещё раз'
  }

  const record = error as { message?: string; code?: string }
  if (record.code && MESSAGE_BY_CODE[record.code]) {
    return MESSAGE_BY_CODE[record.code]
  }

  const message = record.message?.toLowerCase() ?? ''
  if (message.includes('invalid login credentials')) {
    return MESSAGE_BY_CODE.invalid_credentials
  }
  if (message.includes('email not confirmed')) {
    return MESSAGE_BY_CODE.email_not_confirmed
  }
  if (message.includes('user already registered')) {
    return MESSAGE_BY_CODE.user_already_exists
  }
  if (message.includes('password')) {
    return 'Проверьте пароль (минимум 6 символов)'
  }

  return record.message ?? 'Не удалось выполнить запрос. Попробуйте ещё раз'
}
