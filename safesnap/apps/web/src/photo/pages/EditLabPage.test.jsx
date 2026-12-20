import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EditLabPage } from './EditLabPage';

describe('EditLabPage', () => {
  const originalCreateObjectURL = URL.createObjectURL;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:editlab-preview');
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
  });

  it('detects Original photo, generates Demo result, and shows cooperating-editor note', async () => {
    const detectHandler = vi.fn().mockResolvedValue({
      status: 'original',
      method: 'none',
      confidence: 0,
    });
    const editHandler = vi.fn().mockResolvedValue({
      status: 'edited',
      image: '/api/photo/artifacts/edits/editlab_123.png',
      edit_mode: 'mock',
      is_mock: true,
      label: 'Demo result',
    });

    render(<EditLabPage detectHandler={detectHandler} editHandler={editHandler} />);
    expect(screen.getByTestId('editlab-empty-state')).toBeInTheDocument();
    expect(screen.getByTestId('editlab-cooperating-note')).toHaveTextContent(
      'Demo of a cooperating editor. Other tools do not check this.'
    );

    const input = screen.getByTestId('editlab-file-input');
    const file = new File(['orig'], 'orig.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByTestId('editlab-image-label')).toHaveTextContent('Original');
    });

    fireEvent.change(screen.getByTestId('editlab-prompt-input'), {
      target: { value: 'change the background to a beach' },
    });
    fireEvent.click(screen.getByRole('button', { name: /generate/i }));

    await waitFor(() => {
      expect(screen.getByTestId('editlab-edited-result')).toBeInTheDocument();
    });
    expect(screen.getByTestId('editlab-demo-result-badge')).toHaveTextContent('Demo result');
    expect(screen.getByTestId('editlab-output-image')).toHaveAttribute(
      'src',
      '/api/photo/artifacts/edits/editlab_123.png'
    );
  });

  it('detects Protected photo, shows restriction message, and handles empty prompt or editor failure', async () => {
    const detectHandler = vi.fn().mockResolvedValue({
      status: 'protected',
      method: 'watermark',
      confidence: 0.99,
      policy_id: 'pol_99',
    });
    const editHandler = vi
      .fn()
      .mockResolvedValueOnce({
        status: 'protected',
        message: 'Editing restricted. This photo is protected by its owner.',
        method: 'watermark',
        policy_id: 'pol_99',
      })
      .mockRejectedValueOnce({
        error: 'editor_failed',
        message: 'Editor worker crashed.',
      });

    render(<EditLabPage detectHandler={detectHandler} editHandler={editHandler} />);

    const input = screen.getByTestId('editlab-file-input');
    const file = new File(['prot'], 'protected.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByTestId('editlab-image-label')).toHaveTextContent('Protected');
    });

    fireEvent.click(screen.getByRole('button', { name: /generate/i }));
    await waitFor(() => {
      expect(screen.getByTestId('editlab-protected-notice')).toHaveTextContent(
        'Editing restricted. This photo is protected by its owner.'
      );
    });

    // Empty prompt -> error state
    fireEvent.change(screen.getByTestId('editlab-prompt-input'), {
      target: { value: '   ' },
    });
    fireEvent.click(screen.getByRole('button', { name: /generate/i }));
    expect(screen.getByTestId('editlab-error-state')).toHaveTextContent(/empty_prompt/i);

    // Editor failure -> {error, message} error state
    fireEvent.change(screen.getByTestId('editlab-prompt-input'), {
      target: { value: 'sunset studio' },
    });
    fireEvent.click(screen.getByRole('button', { name: /generate/i }));
    await waitFor(() => {
      expect(screen.getByTestId('editlab-error-state')).toHaveTextContent(
        'Editor worker crashed.'
      );
    });
  });
});
