import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import ChatWorkspace from "../components/ChatWorkspace";

export default function ChatPage() {
  const [searchParams] = useSearchParams();
  const courseParam = searchParams.get("course") || "";

  const seed = useMemo(() => {
    if (!courseParam) return null;
    return {
      id: `course-${courseParam}`,
      prompt: `Tell me about ${courseParam}: what it covers, how long it takes, and who it is best for.`,
    };
  }, [courseParam]);

  return <ChatWorkspace seed={seed} />;
}
