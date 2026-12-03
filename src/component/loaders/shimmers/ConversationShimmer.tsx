import { Skeleton } from "@mantine/core";

export function ConversationShimmer() {
  return (
    <div className="flex flex-col-reverse overflow-hidden h-full p-4 space-y-4 z-0">
      <div className="flex justify-end">
        <Skeleton height={45} width="42%" radius="md" animate />
      </div>

      <div className="flex justify-start">
        <Skeleton height={70} width="65%" radius="md" animate />
      </div>

      <div className="flex justify-end">
        <Skeleton height={55} width="50%" radius="md" animate />
      </div>

      <div className="flex justify-start">
        <Skeleton height={45} width="38%" radius="md" animate />
      </div>

      <div className="flex justify-end">
        <Skeleton height={55} width="50%" radius="md" animate />
      </div>

      <div className="flex justify-start">
        <Skeleton height={45} width="38%" radius="md" animate />
      </div>
    </div>
  );
}
