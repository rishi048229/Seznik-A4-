import { type Href, Redirect } from 'expo-router';

/** The old one-off invoice screen grew into the GST bill book. */
export default function InvoiceScreen() {
  return <Redirect href={'/bills' as Href} />;
}
