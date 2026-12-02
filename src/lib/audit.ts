/**
 * Logs a system or user action for auditing via PostgreSQL API.
 */
export async function logAudit(entry: {
  action: string;
  entity: string;
  entityId: string;
  details?: Record<string, any>;
}): Promise<void> {
  try {
    // Get user from local storage session
    const savedUser = localStorage.getItem('ff_user');
    const user = savedUser ? JSON.parse(savedUser) : null;

    const response = await fetch('/api/audit-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...entry,
        actorUid: user?.id || 'system',
        actorEmail: user?.email || 'system@fieldforce.com',
        actorName: user?.name || 'System Process',
      }),
    });

    if (!response.ok) {
      throw new Error(`Audit log failed: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
}