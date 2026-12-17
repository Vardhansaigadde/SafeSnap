import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UploadPage } from './UploadPage';

describe('UploadPage', () => {
  const originalCreateObjectURL = URL.createObjectURL;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:upload-preview');
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
  });

  it('selects, previews, clears, and retries after API error/timeout', () => {
    const onSubmitFile = vi.fn();
    render(
      <UploadPage
        onSubmitFile={onSubmitFile}
        onOpenCamera={vi.fn()}
        onOpenSampleReport={vi.fn()}
        isSubmitting={false}
        jobStatusText=""
        errorMessage="Worker timed out."
        errorCode="timeout"
        isTimedOut
      />
    );

    expect(screen.getByTestId('upload-error-state')).toHaveTextContent(
      /worker timed out/i
    );

    const input = document.querySelector('input[type="file"]');
    const file = new File(['img'], 'sample.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    expect(screen.getByAltText('Selected preview')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /protect photo/i })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: /retry upload/i }));
    expect(onSubmitFile).toHaveBeenCalledWith(file);

    fireEvent.click(screen.getByRole('button', { name: /remove/i }));
    expect(screen.queryByAltText('Selected preview')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /protect photo/i })).toBeDisabled();
  });
});
