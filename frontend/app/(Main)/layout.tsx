import { LoadingScreen } from '@/components/shared/loadingScreen/loadingScreen';

// Main page wrapper with the startup splash.
const Layout = ({ children }: LayoutProps<'/'>) => (
  <div className='bg-background flex min-h-screen flex-col'>
    <LoadingScreen />
    {children}
  </div>
);

export default Layout;
