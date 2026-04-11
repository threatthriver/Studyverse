import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import Onboarding from './Onboarding';
import { handleFirestoreError } from '@/lib/firebase';
import { updateDoc } from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';

vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  updateDoc: vi.fn(),
}));

vi.mock('@/lib/firebase', () => ({
  db: {},
  handleFirestoreError: vi.fn(),
  OperationType: { UPDATE: 'update' },
}));

// Mock motion to render immediately
vi.mock('motion/react', () => ({
  motion: {
    div: ({ children, className, onClick }: any) => <div className={className} onClick={onClick}>{children}</div>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// Mock hooks
vi.mock('@/lib/preferences', () => ({
  usePreferences: () => [3, vi.fn()], // Start at step 3 for the handleFinish test
}));

describe('Onboarding Error Handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls handleFirestoreError when updateDoc fails', async () => {
    const mockUser = { uid: 'test-user-123' } as FirebaseUser;
    const mockOnComplete = vi.fn();
    const testError = new Error('Firestore failure');

    (updateDoc as any).mockRejectedValueOnce(testError);

    render(<Onboarding user={mockUser} onComplete={mockOnComplete} />);

    // At step 3, there's an 'Enter Studyverse' button
    const finishButton = screen.getByText('Enter Studyverse');
    fireEvent.click(finishButton);

    await waitFor(() => {
      expect(updateDoc).toHaveBeenCalled();
    });

    expect(handleFirestoreError).toHaveBeenCalledWith(
      testError,
      'update',
      `users/${mockUser.uid}`
    );
    expect(mockOnComplete).not.toHaveBeenCalled();
  });

  it('calls onComplete when updateDoc succeeds', async () => {
    const mockUser = { uid: 'test-user-123' } as FirebaseUser;
    const mockOnComplete = vi.fn();

    (updateDoc as any).mockResolvedValueOnce(undefined);

    render(<Onboarding user={mockUser} onComplete={mockOnComplete} />);

    // At step 3, there's an 'Enter Studyverse' button
    const finishButton = screen.getByText('Enter Studyverse');
    fireEvent.click(finishButton);

    await waitFor(() => {
      expect(updateDoc).toHaveBeenCalled();
    });

    expect(handleFirestoreError).not.toHaveBeenCalled();
    expect(mockOnComplete).toHaveBeenCalled();
  });
});
