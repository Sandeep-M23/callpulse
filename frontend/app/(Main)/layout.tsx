const Layout = ({ children }: LayoutProps<'/'>) => (
  <div className='bg-background flex min-h-screen flex-col'>{children}</div>
);

export default Layout;
