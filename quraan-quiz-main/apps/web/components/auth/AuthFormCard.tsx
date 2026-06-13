import { ShieldCheck, type LucideIcon } from "lucide-react";
import { Badge } from "@workspace/ui/components/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";

type AuthFormCardProps = {
  badge: string;
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  badgeIcon?: LucideIcon;
};

export function AuthFormCard({
  badge,
  title,
  description,
  children,
  footer,
  badgeIcon: BadgeIcon = ShieldCheck,
}: AuthFormCardProps) {
  return (
    <Card className="mx-auto w-full max-w-[28rem] overflow-hidden rounded-[1.75rem] border-white/50 bg-background/90 shadow-[0_32px_120px_-52px_rgba(15,23,42,0.9)] backdrop-blur-xl">
      <div className="h-1.5 bg-gradient-to-r from-primary via-emerald-400 to-sky-400" />
      <CardHeader className="space-y-5 px-6 pt-6 sm:px-8">
        <Badge
          variant="secondary"
          className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-primary"
        >
          <BadgeIcon className="size-3.5" />
          {badge}
        </Badge>
        <div className="space-y-2">
          <CardTitle className="text-2xl sm:text-3xl">{title}</CardTitle>
          <CardDescription className="text-sm leading-6 sm:text-[0.95rem]">
            {description}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 px-6 pb-6 sm:px-8 sm:pb-8">
        {children}
        {footer ? (
          <div className="border-t border-border/70 pt-4 text-sm text-muted-foreground">
            {footer}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
