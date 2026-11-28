import { ClerkProvider } from '@clerk/react'
import { CLERK_PUBLISHABLE_KEY } from '@/lib/clerk'

// Clerk (Google sign-in) is loaded only on the pages that need it: login,
// register and the Google return pages. Every other page stays lighter.
export default function WithClerk({ children }) {
  return <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} afterSignOutUrl="/">{children}</ClerkProvider>
}
