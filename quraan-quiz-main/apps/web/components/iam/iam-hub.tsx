"use client";

import * as React from "react";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { useDictionary } from "@/hooks/useDictionary";
import { useAuth } from "@/lib/auth/auth-context";
import { hasCapability } from "@/lib/auth/capabilities";
import { CapabilitiesSection } from "./capabilities-section";
import { GroupsSection } from "./groups-section";
import { RolesSection } from "./roles-section";
import { UsersSection } from "./users-section";

type TabKey = "users" | "roles" | "capabilities" | "groups";

type TabConfig = {
  key: TabKey;
  readCapability: string;
};

const TABS: TabConfig[] = [
  { key: "users", readCapability: "users.read" },
  { key: "roles", readCapability: "roles.read" },
  { key: "capabilities", readCapability: "capabilities.read" },
  { key: "groups", readCapability: "groups.read" },
];

export function IamHub() {
  const { t } = useDictionary();
  const { status, user } = useAuth();
  const [activeTab, setActiveTab] = React.useState<TabKey>("users");

  const availableTabs = React.useMemo(
    () => TABS.filter((tab) => hasCapability(user, tab.readCapability)),
    [user]
  );

  React.useEffect(() => {
    if (!availableTabs.some((tab) => tab.key === activeTab)) {
      setActiveTab(availableTabs[0]?.key ?? "users");
    }
  }, [activeTab, availableTabs]);

  if (status === "loading") {
    return (
      <Card>
        <CardContent className="py-8 text-sm text-muted-foreground">
          {t("iam.loading")}
        </CardContent>
      </Card>
    );
  }

  if (availableTabs.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("iam.title")}</CardTitle>
          <CardDescription>{t("iam.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {t("iam.noAccess")}
        </CardContent>
      </Card>
    );
  }

  const canCreateUsers = hasCapability(user, "users.create");
  const canUpdateUsers = hasCapability(user, "users.update");
  const canDeleteUsers = hasCapability(user, "users.delete");
  const canRestoreUsers = hasCapability(user, "users.restore");
  const canReadRoles = hasCapability(user, "roles.read");
  const canCreateRoles = hasCapability(user, "roles.create");
  const canUpdateRoles = hasCapability(user, "roles.update");
  const canDeleteRoles = hasCapability(user, "roles.delete");
  const canReadCapabilities = hasCapability(user, "capabilities.read");
  const canUpdateCapabilities = hasCapability(user, "capabilities.update");
  const canDeleteCapabilities = hasCapability(user, "capabilities.delete");
  const canDeleteGroups = hasCapability(user, "groups.delete");

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader className="gap-4">
          <div>
            <CardTitle>{t("iam.title")}</CardTitle>
            <CardDescription>{t("iam.subtitle")}</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            {availableTabs.map((tab) => (
              <Button
                key={tab.key}
                size="sm"
                variant={activeTab === tab.key ? "default" : "outline"}
                onClick={() => setActiveTab(tab.key)}
              >
                {t(`iam.tabs.${tab.key}`)}
              </Button>
            ))}
          </div>
        </CardHeader>
      </Card>

      {activeTab === "users" && (
        <UsersSection
          canCreate={canCreateUsers}
          canUpdate={canUpdateUsers}
          canDelete={canDeleteUsers}
          canRestore={canRestoreUsers}
          canReadRoles={canReadRoles}
        />
      )}

      {activeTab === "roles" && (
        <RolesSection
          canCreate={canCreateRoles}
          canUpdate={canUpdateRoles}
          canDelete={canDeleteRoles}
          canReadCapabilities={canReadCapabilities}
        />
      )}

      {activeTab === "capabilities" && (
        <CapabilitiesSection
          canUpdate={canUpdateCapabilities}
          canDelete={canDeleteCapabilities}
        />
      )}

      {activeTab === "groups" && <GroupsSection canDelete={canDeleteGroups} />}
    </div>
  );
}
