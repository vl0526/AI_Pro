'use client';
import dynamic from 'next/dynamic';

const App = dynamic(() => import('../components/AppMain'), { ssr: false });

export default function AppWrapper({ apiKey }: { apiKey: string }) {
  return <App apiKey={apiKey} />;
}
