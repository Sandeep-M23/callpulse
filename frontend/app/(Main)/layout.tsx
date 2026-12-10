import { StartupScreen } from '@/components/shared/loading-screen';

const Layout = ({ children }: LayoutProps<'/'>) => (
  <div className='bg-background flex min-h-screen flex-col'>
    <StartupScreen />
    {children}
  </div>
);

export default Layout;
