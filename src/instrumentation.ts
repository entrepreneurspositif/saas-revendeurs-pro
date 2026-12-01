export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startHourlyCatalogSyncScheduler } = await import('@/lib/catalogSync');
    startHourlyCatalogSyncScheduler();
  }
}
