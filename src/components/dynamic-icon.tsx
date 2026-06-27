import { icons, Wallet, type LucideProps } from "lucide-react";

interface DynamicIconProps extends LucideProps {
  name: string;
}

/** Renders a lucide icon by its string name, falling back to Wallet. */
export function DynamicIcon({ name, ...props }: DynamicIconProps) {
  const Icon = (icons as Record<string, React.ComponentType<LucideProps>>)[name] ?? Wallet;
  return <Icon {...props} />;
}
