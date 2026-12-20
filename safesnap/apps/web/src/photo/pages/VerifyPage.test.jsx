import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VerifyPage } from './VerifyPage';

describe('VerifyPage & EditingRestrictedNotice', () => {
  const originalCreateObjectURL = URL.createObjectURL;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:verify-preview');
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
  });

  it('renders empty state and loads sample verify + editing restricted panel', () => {
    render(<VerifyPage />);
    expect(screen.getByTestId('verify-empty-state')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /view sample verify/i }));
    expect(screen.getByTestId('verify-status-badge')).toHaveTextContent(/valid/i);
    expect(screen.getByTestId('policy-card')).toBeInTheDocument();
    expect(screen.getByTestId('editing-restricted-screen')).toHaveTextContent(/editing restricted/i);
    expect(screen.getByTestId('editing-restricted-screen')).toHaveTextContent(/EDIT_RESTRICTED/);
  });

  it('verifies uploaded image and shows EditingRestrictedNotice on 403 EDIT_RESTRICTED', async () => {
    const verifyHandler = vi.fn().mockResolvedValue({
      status: 'recovered',
      method: 'watermark',
      confidence: 0.98,
      policy_id: 'pol_test_99',
      policy: {
        version: '0.2',
        policy_id: 'pol_test_99',
        policy: { ai_editing: 'notAllowed', ai_training: 'notAllowed' },
        fingerprint: 'abcd1234abcd1234',
        key_id: 'safesnap-local-ed25519-v1',
      },
      notes: 'Metadata was stripped; policy recovered via 32-bit DCT watermark ID.',
    });

    const editorGateHandler = vi.fn().mockResolvedValue({
      allowed: false,
      restricted: true,
      error: 'EDIT_RESTRICTED',
      policy_id: 'pol_test_99',
      message: 'Edit refused by SafeSnap compliant editor.',
    });

    render(
      <VerifyPage
        verifyHandler={verifyHandler}
        editorGateHandler={editorGateHandler}
      />
    );

    const input = screen.getByTestId('verify-file-input');
    const file = new File(['img'], 'stripped.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    fireEvent.click(screen.getByRole('button', { name: /verify policy/i }));
    await waitFor(() => {
      expect(screen.getByTestId('verify-status-badge')).toHaveTextContent(/recovered/i);
    });
    expect(screen.getByTestId('verify-method')).toHaveTextContent('watermark');
    expect(screen.getByTestId('policy-id-badge')).toHaveTextContent('pol_test_99');

    fireEvent.click(screen.getByRole('button', { name: /test compliant editor gate/i }));
    await waitFor(() => {
      expect(screen.getByTestId('editing-restricted-screen')).toBeInTheDocument();
    });
    expect(screen.getByTestId('editing-restricted-screen')).toHaveTextContent('pol_test_99');
  });

  it('edits an unprotected photo with a prompt and displays the changed output image', async () => {
    const editorGateHandler = vi.fn().mockResolvedValue({
      allowed: true,
      restricted: false,
      status: 'not_found',
      method: 'none',
      policy_id: '',
      prompt: 'sunset golden studio backdrop',
      edit_mode: 'cpu-preview',
      edited_image_url: '/api/photo/artifacts/edits/edit_abc123.png',
    });

    render(<VerifyPage editorGateHandler={editorGateHandler} />);

    const input = screen.getByTestId('verify-file-input');
    const file = new File(['img'], 'original.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    const promptInput = screen.getByTestId('edit-prompt-input');
    fireEvent.change(promptInput, { target: { value: 'sunset golden studio backdrop' } });

    fireEvent.click(screen.getByRole('button', { name: /test compliant editor gate/i }));
    await waitFor(() => {
      expect(screen.getByTestId('editor-gate-allowed')).toBeInTheDocument();
    });
    expect(editorGateHandler).toHaveBeenCalledWith(file, 'sunset golden studio backdrop');
    expect(screen.getByTestId('edited-output-image')).toHaveAttribute(
      'src',
      '/api/photo/artifacts/edits/edit_abc123.png'
    );
  });
});
