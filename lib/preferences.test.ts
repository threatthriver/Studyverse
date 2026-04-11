import { renderHook, act } from '@testing-library/react';
import { usePreferences } from './preferences';
import { vi, describe, it, expect, beforeEach, Mock } from 'vitest';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';

// Mock the firebase module to avoid real firebase initialization
vi.mock('./firebase', () => ({
  db: {}
}));

// Mock the firestore functions
vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  onSnapshot: vi.fn(),
  setDoc: vi.fn()
}));

describe('usePreferences', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (doc as Mock).mockReturnValue('mocked-doc-ref');
    (onSnapshot as Mock).mockReturnValue(vi.fn()); // Ensure mock unsubscribe is returned
  });

  it('should initialize with default value and loading true', () => {
    const { result } = renderHook(() => usePreferences('uid123', 'theme', 'dark'));
    expect(result.current[0]).toBe('dark');
    expect(result.current[1]).toBeTypeOf('function');
    expect(result.current[2]).toBe(true);
  });

  it('should not subscribe if uid is undefined', () => {
    renderHook(() => usePreferences(undefined, 'theme', 'dark'));
    expect(onSnapshot).not.toHaveBeenCalled();
    expect(doc).not.toHaveBeenCalled();
  });

  it('should subscribe and update value if doc exists and has the key', () => {
    (onSnapshot as Mock).mockImplementation((ref, callback) => {
      // Simulate successful snapshot with data
      callback({
        exists: () => true,
        data: () => ({ theme: 'light' })
      });
      return vi.fn(); // Mock unsubscribe function
    });

    const { result } = renderHook(() => usePreferences('uid123', 'theme', 'dark'));

    // Should be updated from snapshot
    expect(result.current[0]).toBe('light');
    expect(result.current[2]).toBe(false); // loading false
    expect(doc).toHaveBeenCalledWith(expect.anything(), 'userPreferences', 'uid123');
    expect(onSnapshot).toHaveBeenCalled();
  });

  it('should not update value if doc exists but key is missing', () => {
    (onSnapshot as Mock).mockImplementation((ref, callback) => {
      callback({
        exists: () => true,
        data: () => ({ otherKey: 'value' })
      });
      return vi.fn();
    });

    const { result } = renderHook(() => usePreferences('uid123', 'theme', 'dark'));

    // Should remain default
    expect(result.current[0]).toBe('dark');
    expect(result.current[2]).toBe(false);
  });

  it('should set loading false if doc does not exist', () => {
    (onSnapshot as Mock).mockImplementation((ref, callback) => {
      callback({
        exists: () => false,
        data: () => ({})
      });
      return vi.fn();
    });

    const { result } = renderHook(() => usePreferences('uid123', 'theme', 'dark'));

    // Should remain default, but loading is false
    expect(result.current[0]).toBe('dark');
    expect(result.current[2]).toBe(false);
  });

  it('should update preference and local state on setPreference', async () => {
    const { result } = renderHook(() => usePreferences('uid123', 'theme', 'dark'));

    // Call setPreference
    await act(async () => {
      await result.current[1]('light');
    });

    expect(setDoc).toHaveBeenCalledWith('mocked-doc-ref', { theme: 'light' }, { merge: true });
    expect(result.current[0]).toBe('light');
  });

  it('should not call setDoc if uid is undefined in setPreference', async () => {
    const { result } = renderHook(() => usePreferences(undefined, 'theme', 'dark'));

    await act(async () => {
      await result.current[1]('light');
    });

    expect(setDoc).not.toHaveBeenCalled();
    expect(result.current[0]).toBe('dark'); // State shouldn't change
  });

  it('should unsubscribe on unmount', () => {
    const mockUnsubscribe = vi.fn();
    (onSnapshot as Mock).mockReturnValue(mockUnsubscribe);

    const { unmount } = renderHook(() => usePreferences('uid123', 'theme', 'dark'));
    unmount();

    expect(mockUnsubscribe).toHaveBeenCalled();
  });
});
