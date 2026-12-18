import { Tabs } from "@/components/ui";

export function CreateTabs({ active }: { active: "ai" | "editor" | "import" | "review" }) {
  return (
    <Tabs
      active={active}
      items={[
        { key: "ai", href: "/t/create", label: "✨ AI로 만들기" },
        { key: "editor", href: "/t/questions/new", label: "✏️ 직접 등록" },
        { key: "import", href: "/t/import", label: "📄 붙여넣기·파일" },
        { key: "review", href: "/t/review", label: "🔎 승인 대기" },
      ]}
    />
  );
}
