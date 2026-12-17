export interface ViewerErrors {
  name?: string
  phone?: string
}

export interface ViewerValidation {
  ok: boolean
  errors: ViewerErrors
}

/** R7/Д4: имя ≥ 2 символов после trim; телефон ≥ 10 цифр (+, пробелы, скобки, дефисы не считаются) */
export function validateViewer(name: string, phone: string): ViewerValidation {
  const errors: ViewerErrors = {}
  if (name.trim().length < 2) {
    errors.name = 'Имя должно быть не короче 2 символов'
  }
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 10) {
    errors.phone = 'Телефон должен содержать не менее 10 цифр'
  }
  return { ok: Object.keys(errors).length === 0, errors }
}
