import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { validateViewer, type ViewerErrors } from '@/lib/validation'

interface BookingFormProps {
  defaultName?: string
  defaultPhone?: string
  disabled?: boolean
  studentVisible?: boolean
  isStudent?: boolean
  onStudentChange?: (value: boolean) => void
  onValidSubmit: (values: { name: string; phone: string }) => void
}

export function BookingForm({
  defaultName = '',
  defaultPhone = '',
  disabled = false,
  studentVisible = false,
  isStudent = false,
  onStudentChange,
  onValidSubmit,
}: BookingFormProps) {
  const [name, setName] = useState(defaultName)
  const [phone, setPhone] = useState(defaultPhone)
  const [errors, setErrors] = useState<ViewerErrors>({})

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const result = validateViewer(name, phone)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setErrors({})
    onValidSubmit({ name, phone })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <div className="space-y-1">
        <Label htmlFor="viewer-name">Имя</Label>
        <Input
          id="viewer-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(errors.name)}
          autoComplete="name"
        />
        {errors.name && (
          <p role="alert" className="text-sm text-destructive">
            {errors.name}
          </p>
        )}
      </div>
      <div className="space-y-1">
        <Label htmlFor="viewer-phone">Телефон</Label>
        <Input
          id="viewer-phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          aria-invalid={Boolean(errors.phone)}
          autoComplete="tel"
          inputMode="tel"
        />
        {errors.phone && (
          <p role="alert" className="text-sm text-destructive">
            {errors.phone}
          </p>
        )}
      </div>
      {studentVisible && (
        <div className="flex items-center gap-2">
          <input
            id="student-ticket"
            type="checkbox"
            checked={isStudent}
            onChange={(e) => onStudentChange?.(e.target.checked)}
            className="h-4 w-4"
          />
          <Label htmlFor="student-ticket">Студенческий билет (−30%)</Label>
        </div>
      )}
      <Button type="submit" disabled={disabled} className="w-full">
        Забронировать
      </Button>
    </form>
  )
}
