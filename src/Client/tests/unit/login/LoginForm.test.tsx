import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LoginForm } from '@/features/auth/components/LoginForm'
import { text } from '../../setup/text'

const auth = (key: string) => text(key, { ns: 'auth' })

function setup(props: Partial<Parameters<typeof LoginForm>[0]> = {}) {
  const onSubmit = vi.fn()
  const view = render(<LoginForm onSubmit={onSubmit} isPending={false} {...props} />)
  return {
    onSubmit,
    view,
    user: userEvent.setup(),
    account: screen.getByLabelText(auth('accountName')),
    password: screen.getByLabelText(auth('password')),
  }
}

describe('LoginForm', () => {
  it('submits the typed values once', async () => {
    const { user, onSubmit, account, password } = setup()
    await user.type(account, 'admin')
    await user.type(password, '12345678')
    await user.click(screen.getByRole('button', { name: auth('submit') }))

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith({ accountName: 'admin', password: '12345678' })
  })

  it('shows a required message on both fields and does not submit', async () => {
    const { user, onSubmit, account, password } = setup()
    await user.click(screen.getByRole('button', { name: auth('submit') }))

    expect(await screen.findAllByText(auth('required'))).toHaveLength(2)
    expect(account).toBeInvalid()
    expect(password).toBeInvalid()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows and hides the password', async () => {
    const { user, password } = setup()
    expect(password).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: auth('showPassword') }))
    expect(password).toHaveAttribute('type', 'text')

    await user.click(screen.getByRole('button', { name: auth('hidePassword') }))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('displays the error message it receives', () => {
    setup({ errorMessage: 'Login failed' })
    expect(screen.getByRole('alert')).toHaveTextContent('Login failed')
  })

  it('locks the form while the request is pending', () => {
    const { account, password } = setup({ isPending: true })
    expect(account).toBeDisabled()
    expect(password).toBeDisabled()
    expect(screen.getByRole('button', { name: auth('submitting') })).toBeDisabled()
  })

  it('remembers the account name only, never the password', async () => {
    const { user, view, account, password } = setup()
    await user.type(account, 'admin')
    await user.type(password, '12345678')
    await user.click(screen.getByRole('checkbox', { name: auth('rememberMe') }))
    await user.click(screen.getByRole('button', { name: auth('submit') }))
    view.unmount()

    const next = setup()
    expect(next.account).toHaveValue('admin')
    expect(next.password).toHaveValue('')
    expect(JSON.stringify({ ...localStorage })).not.toContain('12345678')
  })
})
