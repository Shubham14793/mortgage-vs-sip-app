import { redirect } from 'next/navigation'

export default function MFRedirectPage() {
  // Redirect legacy /mf route to the new analyzer page
  redirect('/mf-analyzer')
}
