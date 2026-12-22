import { type Href, Redirect } from 'expo-router';

/**
 * The key-based Seznik Assistant chat is retired from the app's menus: people use the AI app they already have
 * (Claude, ChatGPT...) with the Seznik connector instead. Its screens are kept in components/assistant/screens.
 */
export default function AssistantRedirect() {
  return <Redirect href={'/ai' as Href} />;
}
