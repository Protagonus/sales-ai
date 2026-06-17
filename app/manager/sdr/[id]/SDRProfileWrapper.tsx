'use client';

import { useRouter } from 'next/navigation';
import { SDRProfile, SDRProfileProps } from '@/components/manager/SDRProfile';

type Props = Omit<SDRProfileProps, 'onBack' | 'onAnalysisClick'>;

export function SDRProfileWrapper(props: Props) {
  const router = useRouter();
  return (
    <SDRProfile
      {...props}
      onBack={() => router.push('/manager')}
      onAnalysisClick={(id) => router.push(`/analysis/${id}`)}
    />
  );
}
