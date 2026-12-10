const Layout = ({ children }: LayoutProps<'/'>) => {
  return (
    <main className='flex min-h-screen flex-col px-4 py-6 sm:px-6'>
      {children}
    </main>
  );
};

export default Layout;
