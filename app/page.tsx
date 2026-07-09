import AppWrapper from './AppWrapper';

export default function Page() {
  const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';
  return <AppWrapper apiKey={apiKey} />;
}
