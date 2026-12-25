type LinkGroup = { title: string; links: { label: string; href: string }[] }

/** Links in the menu and the footer of the landing page. The header shows the first group. */
export const LINK_GROUPS: [LinkGroup, ...LinkGroup[]] = [
  {
    title: 'Product',
    links: [
      { label: 'Record', href: '#record' },
      { label: 'Website feedback', href: '#website-feedback' },
      { label: 'AI teammates', href: '#ai-teammates' },
      { label: 'Pricing', href: '#pricing' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Blog', href: '/blogs' },
      { label: 'Questions', href: '#faq' },
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Log in', href: '/login' },
      { label: 'Start free', href: '/signup' },
    ],
  },
]
