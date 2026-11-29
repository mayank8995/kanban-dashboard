import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import './AddItemForm.css'

type AddItemFormProps = {
  buttonLabel: string
  inputLabel: string
  placeholder?: string
  submitLabel?: string
  maxLength?: number
  className?: string
  onSubmit: (value: string) => void
}

export function AddItemForm({
  buttonLabel,
  inputLabel,
  placeholder,
  submitLabel = 'Add',
  maxLength,
  className,
  onSubmit,
}: AddItemFormProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [value, setValue] = useState('')
  const toggleRef = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)
  const trimmed = value.trim()
  const classes = ['add-item-form', className].filter(Boolean).join(' ')

  useEffect(() => {
    if (isOpen || !restoreFocus.current) return
    restoreFocus.current = false
    toggleRef.current?.focus()
  }, [isOpen])

  const close = () => {
    restoreFocus.current = true
    setValue('')
    setIsOpen(false)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!trimmed) return
    onSubmit(trimmed)
    setValue('')
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    close()
  }

  if (!isOpen) {
    return (
      <div className={classes}>
        <button
          ref={toggleRef}
          type="button"
          className="add-item-form__toggle"
          onClick={() => setIsOpen(true)}
        >
          + {buttonLabel}
        </button>
      </div>
    )
  }

  return (
    <form className={classes} onSubmit={handleSubmit}>
      <input
        className="add-item-form__input"
        aria-label={inputLabel}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        maxLength={maxLength}
        autoFocus
      />
      <div className="add-item-form__actions">
        <button type="submit" className="add-item-form__button" disabled={!trimmed}>
          {submitLabel}
        </button>
        <button type="button" className="add-item-form__button" onClick={close}>
          Cancel
        </button>
      </div>
    </form>
  )
}
