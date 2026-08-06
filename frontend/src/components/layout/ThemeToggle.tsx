import { Moon, Sun } from 'lucide-react'
import Button from '../ui/Button'
import { useTheme } from '../../hooks/useTheme'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()

  return (
    <Button variant="ghost" size="iconSm" onClick={toggleTheme} aria-label="Toggle theme">
      {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
    </Button>
  )
}
