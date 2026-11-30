import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';

type Stub = ReturnType<typeof base> & {
  phase?: string;
  submit?: () => void;
  submitDetails?: () => void;
  submitCode?: () => void;
  submitEmail?: () => void;
  submitNewPassword?: () => void;
};
const forms = vi.hoisted(() => ({ signIn: {} as Stub, signUp: {} as Stub, reset: {} as Stub }));
vi.mock('./useSignInForm', () => ({ useSignInForm: () => forms.signIn }));
vi.mock('./useSocialSignIn', () => ({
  useSocialSignIn: () => ({
    providers: ['Apple', 'Google'],
    pick: vi.fn(),
    busy: false,
    error: null,
  }),
}));
vi.mock('./useSignUpForm', () => ({ useSignUpForm: () => forms.signUp }));
vi.mock('./useResetPasswordForm', () => ({ useResetPasswordForm: () => forms.reset }));

import { SignIn } from './SignIn';
import { SignUp } from './SignUp';
import { ResetPassword } from './ResetPassword';

const base = () => ({
  email: '',
  setEmail: vi.fn(),
  password: '',
  setPassword: vi.fn(),
  code: '',
  setCode: vi.fn(),
  error: null as string | null,
  busy: false,
});
const wrap = (el: React.ReactElement) => render(<MemoryRouter>{el}</MemoryRouter>);

describe('auth pages', () => {
  beforeEach(() => {
    forms.signIn = { ...base(), submit: vi.fn() };
    forms.signUp = { ...base(), phase: 'collect', submitDetails: vi.fn(), submitCode: vi.fn() };
    forms.reset = { ...base(), phase: 'request', submitEmail: vi.fn(), submitNewPassword: vi.fn() };
  });

  it('SignIn submits, types into the fields, and links to reset + signup', () => {
    wrap(<SignIn />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.com' } });
    expect(forms.signIn.setEmail).toHaveBeenCalledWith('a@b.com');
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(forms.signIn.submit).toHaveBeenCalled();
    expect(screen.getByText('Forgot password?')).toHaveAttribute('href', '/reset');
    expect(screen.getByText('Create an account')).toHaveAttribute('href', '/signup');
  });

  it('SignIn shows the error and a disabled busy label', () => {
    forms.signIn = { ...forms.signIn, error: 'nope', busy: true };
    wrap(<SignIn />);
    expect(screen.getByText('nope')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Signing in…' })).toBeDisabled();
  });

  it('SignUp renders both phases', () => {
    wrap(<SignUp />);
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(forms.signUp.submitDetails).toHaveBeenCalled();
    forms.signUp = { ...forms.signUp, phase: 'confirm', email: 'a@b.com' };
    wrap(<SignUp />);
    expect(screen.getByText(/code we sent to a@b.com/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(forms.signUp.submitCode).toHaveBeenCalled();
  });

  it('ResetPassword renders both phases', () => {
    wrap(<ResetPassword />);
    fireEvent.click(screen.getByRole('button', { name: 'Send code' }));
    expect(forms.reset.submitEmail).toHaveBeenCalled();
    forms.reset = { ...forms.reset, phase: 'confirm', email: 'a@b.com' };
    wrap(<ResetPassword />);
    fireEvent.change(screen.getByLabelText('Reset code'), { target: { value: '42' } });
    expect(forms.reset.setCode).toHaveBeenCalledWith('42');
    fireEvent.click(screen.getByRole('button', { name: 'Save and sign in' }));
    expect(forms.reset.submitNewPassword).toHaveBeenCalled();
  });
});
