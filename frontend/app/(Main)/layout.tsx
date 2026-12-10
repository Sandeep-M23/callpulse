const Layout = ({ children }: LayoutProps<'/'>) => {
  return (
    <div className='flex min-h-screen flex-col'>
      <header className='border-b px-6 py-4'>
        <span className='text-lg font-semibold'>CallPulse</span>
      </header>
      <main className='flex-1 px-6 py-6'>{children}</main>
    </div>
  );
};

export default Layout;
