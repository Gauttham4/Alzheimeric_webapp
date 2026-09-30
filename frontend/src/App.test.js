import { render, screen } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  localStorage.clear();
  window.history.pushState({}, '', '/');
});

test('renders the landing page', () => {
  render(<App />);
  expect(screen.getByText(/Saves Lives/i)).toBeInTheDocument();
});

test('sends visitors without a session from the dashboard to the login page', () => {
  window.history.pushState({}, '', '/dashboard');
  render(<App />);
  expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
});

test('shows the signup form with a password confirmation field', () => {
  window.history.pushState({}, '', '/signup');
  render(<App />);
  expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument();
});
