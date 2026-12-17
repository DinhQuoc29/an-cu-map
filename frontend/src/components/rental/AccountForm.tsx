import { rentalLabels as t } from '@/lib/rentalLabels'
import { useState, type FormEvent } from 'react'
import { message, rentalApi, roles, type Publisher } from '@/api/rentals'

export default function AccountForm({ onLogin }: { onLogin: (user: Publisher) => void }) {
  const [register, setRegister] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const credentials = { username: form.get('username'), password: form.get('password') }
    setBusy(true)
    setError('')
    try {
      onLogin(register ? await rentalApi<Publisher>('/account/register', 'POST', {
        credentials, displayName: form.get('displayName'), role: form.get('role'),
      }) : await rentalApi<Publisher>('/account/login', 'POST', credentials))
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="rental-form" onSubmit={event => { void submit(event) }}>
      <h3 className="text-lg font-bold text-slate-900">{register ? t.createTitle : t.loginTitle}</h3>
      {register && <>
        <label>{t.role}
          <select name="role">{Object.entries(roles).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
        </label>
        <label>{t.displayName}<input required name="displayName" maxLength={100} placeholder={t.displayHint} /></label>
      </>}
      <label>{t.username}
        <input required name="username" autoComplete="username" maxLength={40} pattern="[a-zA-Z0-9._\-]{4,40}" title={t.userHint} />
      </label>
      <label>{t.password}<input required type="password" name="password" minLength={8} maxLength={72}
        placeholder={t.passwordHint} autoComplete={register ? 'new-password' : 'current-password'} /></label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy} className="panel-action panel-action--primary w-full text-sm">
        {register ? t.create : t.login}
      </button>
      <button type="button" className="min-h-10 w-full text-primary-700" disabled={busy}
        onClick={() => { setRegister(!register); setError('') }}>
        {register ? t.haveAccount : t.newAccount}
      </button>
    </form>
  )
}
