import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Legacy unauthenticated tenant direct-purchase endpoint disabled for security.
 * All orders must go through verified payment gateway flows.
 */
export async function POST() {
  return NextResponse.json(
    {
      success: false,
      message: 'Endpoint désactivé pour raison de sécurité. Veuillez utiliser le tunnel de paiement vérifié.',
    },
    { status: 410 }
  );
}
