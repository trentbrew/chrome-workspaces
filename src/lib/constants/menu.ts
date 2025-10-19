import type { MenuItem } from '../types';

export const MENU_ITEMS: MenuItem[] = [
  { 
    icon: '🗂️', 
    label: 'Workspaces',
    action: () => console.log('Show workspaces')
  },
  { 
    icon: '⚙️', 
    label: 'Settings',
    action: () => console.log('Show settings')
  },
  { 
    icon: '📊', 
    label: 'Stats',
    action: () => console.log('Show stats')
  },
];