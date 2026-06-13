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
import { QuestionTypesSection } from "./question-types-section";
import { QuestionsSection } from "./questions-section";

type TabKey = "questions" | "questionTypes";

type TabConfig = {
  key: TabKey;
  readCapability: string;
};

const TABS: TabConfig[] = [
  { key: "questions", readCapability: "questions.read" },
  { key: "questionTypes", readCapability: "question-types.read" },
];

export function QuestionBankHub() {
  const { t } = useDictionary();
  const { status, user } = useAuth();
  const [activeTab, setActiveTab] = React.useState<TabKey>("questions");

  const availableTabs = React.useMemo(
    () => TABS.filter((tab) => hasCapability(user, tab.readCapability)),
    [user]
  );

  React.useEffect(() => {
    if (!availableTabs.some((tab) => tab.key === activeTab)) {
      setActiveTab(availableTabs[0]?.key ?? "questions");
    }
  }, [activeTab, availableTabs]);

  if (status === "loading") {
    return (
      <Card>
        <CardContent className="py-8 text-sm text-muted-foreground">
          {t("questionBank.loading")}
        </CardContent>
      </Card>
    );
  }

  if (availableTabs.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("questionBank.title")}</CardTitle>
          <CardDescription>{t("questionBank.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {t("questionBank.noAccess")}
        </CardContent>
      </Card>
    );
  }

  const canCreateQuestions = hasCapability(user, "questions.create");
  const canUpdateQuestions = hasCapability(user, "questions.update");
  const canDeleteQuestions = hasCapability(user, "questions.delete");
  const canRestoreQuestions = hasCapability(user, "questions.restore");
  const canReadQuestionTypes = hasCapability(user, "question-types.read");
  const canCreateQuestionTypes = hasCapability(user, "question-types.create");
  const canUpdateQuestionTypes = hasCapability(user, "question-types.update");
  const canDeleteQuestionTypes = hasCapability(user, "question-types.delete");

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader className="gap-4">
          <div>
            <CardTitle>{t("questionBank.title")}</CardTitle>
            <CardDescription>{t("questionBank.subtitle")}</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            {availableTabs.map((tab) => (
              <Button
                key={tab.key}
                size="sm"
                variant={activeTab === tab.key ? "default" : "outline"}
                onClick={() => setActiveTab(tab.key)}
              >
                {t(`questionBank.tabs.${tab.key}`)}
              </Button>
            ))}
          </div>
        </CardHeader>
      </Card>

      {activeTab === "questions" && (
        <QuestionsSection
          canCreate={canCreateQuestions}
          canUpdate={canUpdateQuestions}
          canDelete={canDeleteQuestions}
          canRestore={canRestoreQuestions}
          canReadQuestionTypes={canReadQuestionTypes}
        />
      )}

      {activeTab === "questionTypes" && (
        <QuestionTypesSection
          canCreate={canCreateQuestionTypes}
          canUpdate={canUpdateQuestionTypes}
          canDelete={canDeleteQuestionTypes}
        />
      )}
    </div>
  );
}
