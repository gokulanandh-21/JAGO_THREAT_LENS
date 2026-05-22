import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import LoginPage from '../pages/LoginPage';

function renderWithProviders(ui) {
  return render(
    <MemoryRouter>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>
  );
}

describe('LoginPage', () => {
  it('renders sign in form', () => {
    renderWithProviders(<LoginPage />);
    expect(screen.getAllByText('Sign In').length).toBe(2);
    expect(screen.getByPlaceholderText('admin')).toBeInTheDocument();
    expect(screen.getByText('JAGO THREAT LENS')).toBeInTheDocument();
  });

  it('has register toggle', () => {
    renderWithProviders(<LoginPage />);
    expect(screen.getByText("Don't have an account? Register")).toBeInTheDocument();
  });
});
