import { AuthLayout } from '../components/AuthLayout';

export function AuthPage({ inscription = false }: { inscription?: boolean }) {
  return <AuthLayout inscription={inscription} />;
}
