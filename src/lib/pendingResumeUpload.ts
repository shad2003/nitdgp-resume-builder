let pendingFile: File | null = null;

/** Temporarily store a user-selected resume file in memory across SPA auth/route handoff. */
export function setPendingResumeFile(file: File | null): void {
  pendingFile = file;
}

/** Retrieve and clear any pending resume file (prevents duplicate API calls). */
export function consumePendingResumeFile(): File | null {
  const file = pendingFile;
  pendingFile = null;
  return file;
}
