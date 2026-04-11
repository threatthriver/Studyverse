import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { handleFirestoreError, OperationType, auth } from './firebase';

// Mock Firebase dependencies
vi.mock('firebase/app', () => ({
  getApp: vi.fn(),
  getApps: vi.fn(() => []),
  initializeApp: vi.fn(),
}));

vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(() => ({
    currentUser: null,
  })),
  GoogleAuthProvider: vi.fn(),
}));

vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(),
  getDocFromServer: vi.fn(() => Promise.resolve()),
  doc: vi.fn(),
}));

describe('handleFirestoreError', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // Reset currentUser to null before each test by default
    (auth as any).currentUser = null;

    // Spy on console.error
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should throw an error with stringified JSON and log to console when given an Error instance', () => {
    const testError = new Error('Test error message');
    const expectedErrorString = JSON.stringify({
      error: 'Test error message',
      authInfo: {
        userId: undefined,
        email: undefined,
        emailVerified: undefined,
        isAnonymous: undefined,
        tenantId: undefined,
        providerInfo: []
      },
      operationType: OperationType.GET,
      path: 'test/path'
    });

    expect(() => handleFirestoreError(testError, OperationType.GET, 'test/path')).toThrowError(expectedErrorString);
    expect(consoleErrorSpy).toHaveBeenCalledWith('Firestore Error: ', expectedErrorString);
  });

  it('should throw an error with stringified JSON when given a non-Error object (string)', () => {
    const testError = 'Just a string error';
    const expectedErrorString = JSON.stringify({
      error: 'Just a string error',
      authInfo: {
        userId: undefined,
        email: undefined,
        emailVerified: undefined,
        isAnonymous: undefined,
        tenantId: undefined,
        providerInfo: []
      },
      operationType: OperationType.CREATE,
      path: 'another/path'
    });

    expect(() => handleFirestoreError(testError, OperationType.CREATE, 'another/path')).toThrowError(expectedErrorString);
    expect(consoleErrorSpy).toHaveBeenCalledWith('Firestore Error: ', expectedErrorString);
  });

  it('should include full currentUser information in authInfo when available', () => {
    (auth as any).currentUser = {
      uid: 'test-user-id',
      email: 'test@example.com',
      emailVerified: true,
      isAnonymous: false,
      tenantId: 'test-tenant',
      providerData: [
        {
          providerId: 'google.com',
          displayName: 'Test User',
          email: 'test@example.com',
          photoURL: 'https://example.com/photo.jpg'
        }
      ]
    };

    const testError = new Error('Auth test error');
    const expectedErrorString = JSON.stringify({
      error: 'Auth test error',
      authInfo: {
        userId: 'test-user-id',
        email: 'test@example.com',
        emailVerified: true,
        isAnonymous: false,
        tenantId: 'test-tenant',
        providerInfo: [
          {
            providerId: 'google.com',
            displayName: 'Test User',
            email: 'test@example.com',
            photoUrl: 'https://example.com/photo.jpg'
          }
        ]
      },
      operationType: OperationType.UPDATE,
      path: null
    });

    expect(() => handleFirestoreError(testError, OperationType.UPDATE, null)).toThrowError(expectedErrorString);
  });

  it('should handle null currentUser correctly', () => {
    (auth as any).currentUser = null;

    const testError = new Error('Null user test');
    const expectedErrorString = JSON.stringify({
      error: 'Null user test',
      authInfo: {
        userId: undefined,
        email: undefined,
        emailVerified: undefined,
        isAnonymous: undefined,
        tenantId: undefined,
        providerInfo: []
      },
      operationType: OperationType.DELETE,
      path: 'some/null/path'
    });

    expect(() => handleFirestoreError(testError, OperationType.DELETE, 'some/null/path')).toThrowError(expectedErrorString);
  });
});
